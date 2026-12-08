"use server";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { resolveOrCreateUserForEmail } from "@/lib/auth-provisioning";
import { getAccessibleSite, getViewer } from "@/lib/website/access";
import {
  MAX_FIELD_LENGTH,
  STANDARD_GROUPS,
  parseFieldDefs,
  slugify,
} from "@/lib/website/fields";
import type {
  ClientSite,
  ProductAvailability,
  SiteFieldDef,
  SiteMedia,
} from "@/lib/supabase/types";

export type FormState = { error: string | null; ok?: boolean };

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
// No SVG: an SVG served from our storage origin could carry script.
const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function str(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  if (typeof v !== "string") return null;
  const trimmed = v.trim();
  return trimmed.length ? trimmed : null;
}

/** Only http(s) links are allowed in url/image fields — blocks javascript: etc. */
function cleanUrl(value: string): string | null {
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Only https links are allowed for the staff/admin link. */
function cleanHttpsUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

async function requireSite(siteId: string) {
  const access = await getAccessibleSite(siteId);
  if (!access) redirect("/dashboard/website");
  return access;
}

async function requireAdmin() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) redirect("/dashboard/website");
  return viewer;
}

function revalidateSite(siteId: string) {
  revalidatePath(`/dashboard/website/${siteId}`, "layout");
}

// ---------------------------------------------------------------------------
// Content (text fields, hours, announcement, SEO …) — live as soon as saved.

export async function saveSiteContent(
  siteId: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const { site } = await requireSite(siteId);

  const defs: SiteFieldDef[] = [
    ...STANDARD_GROUPS.flatMap((g) => g.fields),
    ...site.field_defs,
  ];

  const content: Record<string, string> = { ...site.content };
  for (const def of defs) {
    const raw = str(formData, def.key);
    if (!raw) {
      delete content[def.key];
      continue;
    }
    const value = raw.slice(0, MAX_FIELD_LENGTH);
    if (def.type === "url" || def.type === "image") {
      const url = cleanUrl(value);
      if (!url) return { error: `"${def.label}" must be a valid web address (https://…).` };
      content[def.key] = url;
    } else {
      content[def.key] = value;
    }
  }

  const { error } = await createAdminClient()
    .from("client_sites")
    .update({ content })
    .eq("id", site.id);
  if (error) return { error: "Could not save your changes. Please try again." };

  revalidateSite(site.id);
  return { error: null, ok: true };
}

// ---------------------------------------------------------------------------
// Image uploads

async function uploadImage(
  siteId: string,
  file: File
): Promise<{ media: SiteMedia | null; error: string | null }> {
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return { media: null, error: "Images must be JPG, PNG, WebP or GIF." };
  if (file.size > MAX_UPLOAD_BYTES) {
    return { media: null, error: "Images must be 5MB or smaller." };
  }

  const admin = createAdminClient();
  const path = `${siteId}/${randomUUID()}.${ext}`;
  const { error: uploadError } = await admin.storage
    .from("site-media")
    .upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
  if (uploadError) return { media: null, error: "Upload failed. Please try again." };

  const { data: pub } = admin.storage.from("site-media").getPublicUrl(path);
  const { data: media, error } = await admin
    .from("site_media")
    .insert({
      site_id: siteId,
      path,
      url: pub.publicUrl,
      filename: file.name.slice(0, 120),
      size_bytes: file.size,
    })
    .select("*")
    .single<SiteMedia>();
  if (error || !media) {
    await admin.storage.from("site-media").remove([path]);
    return { media: null, error: "Upload failed. Please try again." };
  }
  return { media, error: null };
}

export async function uploadSiteMedia(
  siteId: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const { site } = await requireSite(siteId);
  const files = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Choose at least one image." };
  if (files.length > 10) return { error: "Upload up to 10 images at a time." };

  for (const file of files) {
    const { error } = await uploadImage(site.id, file);
    if (error) return { error: `${file.name}: ${error}` };
  }
  revalidateSite(site.id);
  return { error: null, ok: true };
}

export async function deleteSiteMedia(siteId: string, mediaId: string) {
  const { site } = await requireSite(siteId);
  const admin = createAdminClient();
  const { data: media } = await admin
    .from("site_media")
    .select("id, path")
    .eq("id", mediaId)
    .eq("site_id", site.id)
    .maybeSingle<{ id: string; path: string }>();
  if (!media) return;
  await admin.storage.from("site-media").remove([media.path]);
  await admin.from("site_media").delete().eq("id", media.id);
  revalidateSite(site.id);
}

// ---------------------------------------------------------------------------
// Products

const AVAILABILITY: ProductAvailability[] = ["in_stock", "low_stock", "out_of_stock"];

export async function saveProduct(
  siteId: string,
  productId: string | null,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const { site } = await requireSite(siteId);

  const name = str(formData, "name");
  if (!name) return { error: "Product name is required." };

  const priceRaw = str(formData, "price");
  let price: number | null = null;
  if (priceRaw) {
    price = Number(priceRaw);
    if (!Number.isFinite(price) || price < 0 || price > 99999999) {
      return { error: "Price must be a positive number." };
    }
  }

  const availability = str(formData, "availability") as ProductAvailability | null;
  const sortRaw = Number(str(formData, "sort_order") ?? "0");

  let imageUrl = str(formData, "image_url");
  if (imageUrl) {
    imageUrl = cleanUrl(imageUrl);
    if (!imageUrl) return { error: "Image address must be a valid web address." };
  }
  const file = formData.get("image_file");
  if (file instanceof File && file.size > 0) {
    const { media, error } = await uploadImage(site.id, file);
    if (error || !media) return { error };
    imageUrl = media.url;
  }

  const row = {
    site_id: site.id,
    name: name.slice(0, 200),
    description: (str(formData, "description") ?? "").slice(0, MAX_FIELD_LENGTH) || null,
    category: str(formData, "category")?.slice(0, 80) ?? null,
    price,
    price_label: str(formData, "price_label")?.slice(0, 60) ?? null,
    image_url: imageUrl,
    availability: availability && AVAILABILITY.includes(availability) ? availability : "in_stock",
    featured: formData.get("featured") === "on",
    visible: formData.get("visible") === "on",
    sort_order: Number.isFinite(sortRaw) ? Math.trunc(sortRaw) : 0,
  };

  const admin = createAdminClient();
  const { error } = productId
    ? await admin.from("site_products").update(row).eq("id", productId).eq("site_id", site.id)
    : await admin.from("site_products").insert(row);
  if (error) return { error: "Could not save the product. Please try again." };

  revalidateSite(site.id);
  if (productId) redirect(`/dashboard/website/${site.id}/products`);
  return { error: null, ok: true };
}

export async function deleteProduct(siteId: string, productId: string) {
  const { site } = await requireSite(siteId);
  await createAdminClient()
    .from("site_products")
    .delete()
    .eq("id", productId)
    .eq("site_id", site.id);
  revalidateSite(site.id);
}

export async function setProductAvailability(
  siteId: string,
  productId: string,
  availability: ProductAvailability
) {
  const { site } = await requireSite(siteId);
  if (!AVAILABILITY.includes(availability)) return;
  await createAdminClient()
    .from("site_products")
    .update({ availability })
    .eq("id", productId)
    .eq("site_id", site.id);
  revalidateSite(site.id);
}

export async function setProductVisible(siteId: string, productId: string, visible: boolean) {
  const { site } = await requireSite(siteId);
  await createAdminClient()
    .from("site_products")
    .update({ visible })
    .eq("id", productId)
    .eq("site_id", site.id);
  revalidateSite(site.id);
}

// ---------------------------------------------------------------------------
// Enquiries

export async function setEnquiryStatus(
  siteId: string,
  enquiryId: string,
  status: "new" | "in_progress" | "done"
) {
  const { site } = await requireSite(siteId);
  if (!["new", "in_progress", "done"].includes(status)) return;
  await createAdminClient()
    .from("site_enquiries")
    .update({ status })
    .eq("id", enquiryId)
    .eq("site_id", site.id);
  revalidateSite(site.id);
}

export async function deleteEnquiry(siteId: string, enquiryId: string) {
  const { site } = await requireSite(siteId);
  await createAdminClient()
    .from("site_enquiries")
    .delete()
    .eq("id", enquiryId)
    .eq("site_id", site.id);
  revalidateSite(site.id);
}

// ---------------------------------------------------------------------------
// Qp Digital admin: create sites, assign them to client accounts, define
// extra editable fields.

async function resolveOwner(
  email: string | null,
  invite: boolean
): Promise<{ ownerId: string | null; error: string | null }> {
  if (!email) return { ownerId: null, error: null };
  const normalized = email.toLowerCase();

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("email", normalized)
    .maybeSingle<{ id: string }>();
  if (existing) return { ownerId: existing.id, error: null };

  if (!invite) {
    return {
      ownerId: null,
      error: `No Qp Digital account for ${normalized}. Tick "Invite them" to create one and email a set-password link.`,
    };
  }
  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
    return { ownerId: await resolveOrCreateUserForEmail(normalized, siteUrl), error: null };
  } catch {
    return { ownerId: null, error: "Could not create an account for that email." };
  }
}

export async function createSite(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const name = str(formData, "name");
  if (!name) return { error: "Site name is required." };
  const slug = slugify(str(formData, "slug") ?? name);
  if (!slug) return { error: "Please enter a valid site ID." };

  const ownerEmail = str(formData, "owner_email");
  const { ownerId, error: ownerError } = await resolveOwner(
    ownerEmail,
    formData.get("invite") === "on"
  );
  if (ownerError) return { error: ownerError };

  const domainRaw = str(formData, "domain");
  const { data, error } = await createAdminClient()
    .from("client_sites")
    .insert({
      name,
      slug,
      owner_id: ownerId,
      domain: domainRaw ? domainRaw.replace(/^https?:\/\//i, "").replace(/\/.*$/, "") : null,
      content: { business_name: name },
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    if (error?.code === "23505") return { error: `"${slug}" is already taken — choose another site ID.` };
    return { error: "Could not create the site." };
  }

  revalidatePath("/dashboard/website", "layout");
  redirect("/dashboard/website/admin");
}

export async function updateSiteAdmin(
  siteId: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin();
  const admin = createAdminClient();

  const name = str(formData, "name");
  if (!name) return { error: "Site name is required." };

  const { defs, errors } = parseFieldDefs(String(formData.get("field_defs") ?? ""));
  if (errors.length) return { error: errors.join(" ") };

  const ownerEmail = str(formData, "owner_email");
  const { ownerId, error: ownerError } = await resolveOwner(
    ownerEmail,
    formData.get("invite") === "on"
  );
  if (ownerError) return { error: ownerError };

  const domainRaw = str(formData, "domain");
  const { error } = await admin
    .from("client_sites")
    .update({
      name,
      owner_id: ownerId,
      domain: domainRaw ? domainRaw.replace(/^https?:\/\//i, "").replace(/\/.*$/, "") : null,
      status: formData.get("status") === "paused" ? "paused" : "active",
      field_defs: defs,
      staff_url: cleanHttpsUrl(str(formData, "staff_url")),
    } satisfies Partial<ClientSite>)
    .eq("id", siteId);
  if (error) return { error: "Could not save the site." };

  revalidatePath("/dashboard/website", "layout");
  return { error: null, ok: true };
}

export async function deleteSite(siteId: string) {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: media } = await admin
    .from("site_media")
    .select("path")
    .eq("site_id", siteId)
    .returns<{ path: string }[]>();
  if (media?.length) await admin.storage.from("site-media").remove(media.map((m) => m.path));
  await admin.from("client_sites").delete().eq("id", siteId);
  revalidatePath("/dashboard/website", "layout");
  redirect("/dashboard/website/admin");
}

// ---------------------------------------------------------------------------
// Access codes (admin creates; client redeems at /access)


const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L

function generateCode(): string {
  const bytes = randomBytes(12);
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]);
  return `QP-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}-${chars.slice(8, 12).join("")}`;
}

function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function hashCode(input: string): string {
  return createHash("sha256").update(normalizeCode(input)).digest("hex");
}

export type CodeState = FormState & { code?: string };

export async function createAccessCode(
  siteId: string,
  _prev: CodeState,
  formData: FormData
): Promise<CodeState> {
  await requireAdmin();
  const code = generateCode();
  const { error } = await createAdminClient()
    .from("site_access_codes")
    .insert({
      site_id: siteId,
      code_hash: hashCode(code),
      code_hint: code.slice(-4),
      label: str(formData, "label")?.slice(0, 80) ?? null,
    });
  if (error) return { error: "Could not create a code." };
  revalidatePath("/dashboard/website/admin");
  return { error: null, ok: true, code };
}

export async function revokeAccessCode(codeId: string) {
  await requireAdmin();
  await createAdminClient().from("site_access_codes").update({ revoked: true }).eq("id", codeId);
  revalidatePath("/dashboard/website/admin");
}

/** Public: exchanges a valid code for a signed-in session on the site's owner account. */
export async function redeemAccessCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = String(formData.get("code") ?? "");
  const emailInput = String(formData.get("email") ?? "").trim().toLowerCase();
  if (normalizeCode(raw).length < 8) return { error: "That code isn't valid." };

  const admin = createAdminClient();
  const { data: row } = await admin
    .from("site_access_codes")
    .select("id, site_id, revoked, email")
    .eq("code_hash", hashCode(raw))
    .maybeSingle<{ id: string; site_id: string; revoked: boolean; email: string | null }>();
  // A code issued for a specific email only works with that email.
  const emailMismatch = !!row?.email && row.email.toLowerCase() !== emailInput;
  if (!row || row.revoked || emailMismatch) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return { error: "That code isn't valid." };
  }

  const { data: site } = await admin
    .from("client_sites")
    .select("id, slug, owner_id")
    .eq("id", row.site_id)
    .maybeSingle<{ id: string; slug: string; owner_id: string | null }>();
  if (!site) return { error: "That code isn't valid." };

  let ownerId = site.owner_id;
  if (!ownerId) {
    // No account assigned yet: use the email the code was issued for (an
    // existing account, or a new passwordless one), else a throwaway address.
    if (row.email) {
      const { data: existing } = await admin
        .from("profiles")
        .select("id")
        .eq("email", row.email.toLowerCase())
        .maybeSingle<{ id: string }>();
      ownerId = existing?.id ?? null;
    }
    if (!ownerId) {
      const { data: created, error } = await admin.auth.admin.createUser({
        email: row.email ?? `${site.slug}-${randomUUID().slice(0, 8)}@clients.qpdigital.local`,
        email_confirm: true,
      });
      if (error || !created.user) return { error: "Could not sign you in. Contact Qp Digital." };
      ownerId = created.user.id;
    }
    await admin.from("client_sites").update({ owner_id: ownerId }).eq("id", site.id);
  }

  const { data: userData } = await admin.auth.admin.getUserById(ownerId);
  // First ever sign-in: let them choose a password, then continue to their site.
  const firstTime = !userData?.user?.last_sign_in_at;
  const email = userData?.user?.email;
  if (!email) return { error: "Could not sign you in. Contact Qp Digital." };

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) return { error: "Could not sign you in. Contact Qp Digital." };

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({
    type: "magiclink",
    token_hash: tokenHash,
  });
  if (verifyError) return { error: "Could not sign you in. Contact Qp Digital." };

  await admin
    .from("site_access_codes")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", row.id);

  const dest = `/dashboard/website/${site.id}`;
  redirect(firstTime ? `/auth/set-password?next=${encodeURIComponent(dest)}` : dest);
}

// ---------------------------------------------------------------------------
// Shop admin password (the client's separate admin page, e.g. MobiXpert staff)

export type AdminPasswordState = FormState & { password?: string };

/**
 * Sets a NEW password on the client's admin page and shows it once. Passwords
 * are stored hashed on the admin page, so the current one can't be looked up —
 * resetting is how a forgotten password is recovered. Needs STAFF_ADMIN_KEY set
 * both here and on the admin page's host.
 */
export async function resetShopAdminPassword(
  siteId: string,
  _prev: AdminPasswordState
): Promise<AdminPasswordState> {
  const { site } = await requireSite(siteId);
  const key = process.env.STAFF_ADMIN_KEY;
  if (!site.staff_url || !key) {
    return { error: "Password reset isn't set up for this site yet. Contact Qp Digital." };
  }

  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(12);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  const password = `${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}-${chars.slice(8, 12).join("")}`;

  try {
    const res = await fetch(`${new URL(site.staff_url).origin}/api/staff/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) return { error: "Could not reset the password. Please try again." };
  } catch {
    return { error: "Could not reach the admin page. Please try again." };
  }
  return { error: null, ok: true, password };
}
