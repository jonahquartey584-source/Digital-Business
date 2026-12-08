"use client";

import { useActionState } from "react";
import {
  saveSiteContent,
  saveProduct,
  uploadSiteMedia,
  createSite,
  updateSiteAdmin,
  createAccessCode,
  type FormState,
  type CodeState,
} from "@/lib/website/actions";
import { SubmitButton } from "@/components/submit-button";
import { STANDARD_GROUPS } from "@/lib/website/fields";
import type { ClientSite, SiteProduct } from "@/lib/supabase/types";

function Status({ state, okText = "Saved — your website is updated." }: { state: FormState; okText?: string }) {
  if (state.error)
    return <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">{state.error}</p>;
  if (state.ok)
    return <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">{okText}</p>;
  return null;
}

export function ContentForm({ site }: { site: ClientSite }) {
  const [state, action] = useActionState(saveSiteContent.bind(null, site.id), { error: null });
  const groups = [...STANDARD_GROUPS];
  if (site.field_defs.length) {
    groups.push({ title: "Page content", description: "Text and images specific to your website.", fields: site.field_defs });
  }
  return (
    <form action={action} className="space-y-6">
      {groups.map((group) => (
        <section key={group.title} className="card space-y-4 p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-cream">{group.title}</h2>
            {group.description && <p className="mt-1 text-sm text-cream-dim">{group.description}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {group.fields.map((f) => (
              <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                <label className="label" htmlFor={f.key}>{f.label}</label>
                {f.type === "textarea" ? (
                  <textarea className="input" id={f.key} name={f.key} rows={3} defaultValue={site.content[f.key] ?? ""} />
                ) : (
                  <input
                    className="input"
                    id={f.key}
                    name={f.key}
                    type="text"
                    defaultValue={site.content[f.key] ?? ""}
                    placeholder={f.type === "url" || f.type === "image" ? "https://…" : ""}
                  />
                )}
                {f.type === "image" && (
                  <p className="mt-1 text-xs text-cream-dim">Upload in the Images tab, then paste the link here.</p>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="sticky bottom-4 flex items-center gap-4 rounded-xl border border-ink-border bg-ink-soft p-4">
        <SubmitButton pendingText="Saving…" className="btn-primary">Save &amp; publish</SubmitButton>
        <div className="min-w-0 flex-1"><Status state={state} /></div>
      </div>
    </form>
  );
}

export function ProductForm({ siteId, product }: { siteId: string; product: SiteProduct | null }) {
  const [state, action] = useActionState(saveProduct.bind(null, siteId, product?.id ?? null), { error: null });
  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="font-display text-lg font-bold text-cream">{product ? "Edit product" : "Add a product"}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="name">Name</label>
          <input className="input" id="name" name="name" defaultValue={product?.name ?? ""} required />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="description">Description</label>
          <textarea className="input" id="description" name="description" rows={3} defaultValue={product?.description ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="category">Category</label>
          <input className="input" id="category" name="category" defaultValue={product?.category ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="price">Price</label>
          <input className="input" id="price" name="price" type="number" step="0.01" min="0" defaultValue={product?.price ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="price_label">Price text (optional, overrides price)</label>
          <input className="input" id="price_label" name="price_label" placeholder="From £25" defaultValue={product?.price_label ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="availability">Stock</label>
          <select className="input" id="availability" name="availability" defaultValue={product?.availability ?? "in_stock"}>
            <option value="in_stock">In stock</option>
            <option value="low_stock">Low stock</option>
            <option value="out_of_stock">Out of stock</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="image_file">Upload photo</label>
          <input className="input" id="image_file" name="image_file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" />
        </div>
        <div>
          <label className="label" htmlFor="image_url">…or photo link</label>
          <input className="input" id="image_url" name="image_url" placeholder="https://…" defaultValue={product?.image_url ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="sort_order">Order (lower shows first)</label>
          <input className="input" id="sort_order" name="sort_order" type="number" defaultValue={product?.sort_order ?? 0} />
        </div>
        <div className="flex items-end gap-6 pb-2 text-sm text-cream-dim">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="visible" defaultChecked={product?.visible ?? true} /> Show on website
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="featured" defaultChecked={product?.featured ?? false} /> Featured
          </label>
        </div>
      </div>
      <Status state={state} okText="Product added — it's live on your website." />
      <SubmitButton pendingText="Saving…" className="btn-primary">{product ? "Save changes" : "Add product"}</SubmitButton>
    </form>
  );
}

export function MediaUploadForm({ siteId }: { siteId: string }) {
  const [state, action] = useActionState(uploadSiteMedia.bind(null, siteId), { error: null });
  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="font-display text-lg font-bold text-cream">Upload images</h2>
      <input className="input" name="files" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" required />
      <p className="text-xs text-cream-dim">JPG, PNG, WebP or GIF, up to 5MB each.</p>
      <Status state={state} okText="Uploaded." />
      <SubmitButton pendingText="Uploading…" className="btn-primary">Upload</SubmitButton>
    </form>
  );
}

export function NewSiteForm() {
  const [state, action] = useActionState(createSite, { error: null });
  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="font-display text-lg font-bold text-cream">New client site</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ns-name">Business name</label>
          <input className="input" id="ns-name" name="name" required placeholder="MobiXpert" />
        </div>
        <div>
          <label className="label" htmlFor="ns-slug">Site ID (used by the website code)</label>
          <input className="input" id="ns-slug" name="slug" placeholder="mobixpert" />
        </div>
        <div>
          <label className="label" htmlFor="ns-domain">Live domain (optional)</label>
          <input className="input" id="ns-domain" name="domain" placeholder="mobixpert.co.uk" />
        </div>
        <div>
          <label className="label" htmlFor="ns-owner">Client login email (optional)</label>
          <input className="input" id="ns-owner" name="owner_email" type="email" />
          <label className="mt-1 flex items-center gap-2 text-xs text-cream-dim">
            <input type="checkbox" name="invite" /> Invite them if they have no account yet
          </label>
        </div>
      </div>
      <p className="text-xs text-cream-dim">
        You can leave the email blank and just give the client an access code instead.
      </p>
      <Status state={state} />
      <SubmitButton pendingText="Creating…" className="btn-primary">Create site</SubmitButton>
    </form>
  );
}

export function SiteAdminForm({ site, ownerEmail, fieldDefs }: { site: ClientSite; ownerEmail: string; fieldDefs: string }) {
  const [state, action] = useActionState(updateSiteAdmin.bind(null, site.id), { error: null });
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Business name</label>
          <input className="input" name="name" defaultValue={site.name} required />
        </div>
        <div>
          <label className="label">Live domain</label>
          <input className="input" name="domain" defaultValue={site.domain ?? ""} />
        </div>
        <div>
          <label className="label">Client login email</label>
          <input className="input" name="owner_email" type="email" defaultValue={ownerEmail} />
          <label className="mt-1 flex items-center gap-2 text-xs text-cream-dim">
            <input type="checkbox" name="invite" /> Invite them if they have no account yet
          </label>
        </div>
        <div>
          <label className="label">Status</label>
          <select className="input" name="status" defaultValue={site.status}>
            <option value="active">Active</option>
            <option value="paused">Paused (website shows no live content)</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Admin page link shown to the client (optional, https)</label>
          <input className="input" name="staff_url" defaultValue={site.staff_url ?? ""} placeholder="https://mobixpert.netlify.app/staff" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Extra editable fields — one per line: key | Label | text/textarea/url/image</label>
          <textarea className="input font-mono text-xs" name="field_defs" rows={4} defaultValue={fieldDefs} placeholder="hero_title | Homepage headline | text" />
        </div>
      </div>
      <Status state={state} okText="Saved." />
      <SubmitButton pendingText="Saving…" className="btn-secondary">Save site</SubmitButton>
    </form>
  );
}

export function AccessCodeForm({ siteId }: { siteId: string }) {
  const [state, action] = useActionState<CodeState, FormData>(createAccessCode.bind(null, siteId), { error: null });
  return (
    <form action={action} className="space-y-3">
      <div className="flex gap-2">
        <input className="input" name="label" placeholder="Label (e.g. Owner)" />
        <SubmitButton pendingText="…" className="btn-secondary whitespace-nowrap">New code</SubmitButton>
      </div>
      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      {state.code && (
        <div className="rounded-lg border border-gold-600/40 bg-gold-500/10 p-3">
          <p className="font-mono text-lg tracking-widest text-gold-300">{state.code}</p>
          <p className="mt-1 text-xs text-cream-dim">Copy it now — it can&apos;t be shown again. The client enters it at /access.</p>
        </div>
      )}
    </form>
  );
}
