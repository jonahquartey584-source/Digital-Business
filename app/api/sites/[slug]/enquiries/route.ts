import { createAdminClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CORS_HEADERS, getPublicSite } from "@/lib/website/public";

export const dynamic = "force-dynamic";

const MAX_PER_HOUR = 40;

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

function clip(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim().slice(0, max);
  return t || null;
}

/** Public: a visitor submits a contact/enquiry form on the client's website. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const json = (body: object, status = 200) => Response.json(body, { status, headers: CORS_HEADERS });
  if (!isSupabaseConfigured) return json({ error: "unavailable" }, 503);

  const site = await getPublicSite(slug);
  if (!site) return json({ error: "not_found" }, 404);

  let data: Record<string, unknown> = {};
  try {
    const type = req.headers.get("content-type") ?? "";
    data = type.includes("application/json")
      ? await req.json()
      : Object.fromEntries(await req.formData());
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  // Honeypot: real visitors never fill this hidden field.
  if (clip(data.website_url, 100)) return json({ ok: true });

  const name = clip(data.name, 120);
  const email = clip(data.email, 200);
  const phone = clip(data.phone, 40);
  const message = clip(data.message, 4000);
  if (!name || (!email && !phone)) return json({ error: "Please give your name and a phone or email." }, 400);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Invalid email." }, 400);

  const admin = createAdminClient();
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await admin
    .from("site_enquiries")
    .select("id", { count: "exact", head: true })
    .eq("site_id", site.id)
    .gte("created_at", since);
  if ((count ?? 0) >= MAX_PER_HOUR) return json({ error: "Too many messages — please try again later." }, 429);

  const { error } = await admin.from("site_enquiries").insert({
    site_id: site.id,
    name,
    email,
    phone,
    message,
    subject: clip(data.subject, 200),
  });
  if (error) return json({ error: "Could not send." }, 500);
  return json({ ok: true });
}
