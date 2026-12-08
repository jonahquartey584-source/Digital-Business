import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/website/access";
import { serializeFieldDefs } from "@/lib/website/fields";
import { AccessCodeForm, NewSiteForm, SiteAdminForm } from "@/components/website-forms";
import { deleteSite, revokeAccessCode } from "@/lib/website/actions";
import type { ClientSite } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

interface CodeRow { id: string; site_id: string; code_hint: string; label: string | null; revoked: boolean; last_used_at: string | null }

export default async function WebsiteAdminPage() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) redirect("/dashboard/website");

  const admin = createAdminClient();
  const [{ data: sites }, { data: codes }] = await Promise.all([
    admin.from("client_sites").select("*").order("name"),
    admin.from("site_access_codes").select("id, site_id, code_hint, label, revoked, last_used_at").order("created_at"),
  ]);
  const siteList = (sites as ClientSite[]) ?? [];
  const codeList = (codes as CodeRow[]) ?? [];

  const ownerIds = [...new Set(siteList.map((s) => s.owner_id).filter(Boolean))] as string[];
  const { data: owners } = ownerIds.length
    ? await admin.from("profiles").select("id, email").in("id", ownerIds)
    : { data: [] };
  const emailById = new Map(((owners as { id: string; email: string | null }[]) ?? []).map((o) => [o.id, o.email ?? ""]));

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-cream">Client websites</h1>
      <NewSiteForm />

      {siteList.map((site) => {
        const email = site.owner_id ? emailById.get(site.owner_id) ?? "" : "";
        const hidden = email.endsWith("@clients.qpdigital.local");
        return (
          <details key={site.id} className="card p-6">
            <summary className="flex cursor-pointer items-center justify-between gap-2">
              <span className="font-display text-lg font-bold text-cream">{site.name}
                <span className="ml-2 font-mono text-xs text-cream-dim">{site.slug}</span>
              </span>
              <span className={site.status === "active" ? "badge-success" : "badge-warning"}>{site.status}</span>
            </summary>
            <div className="mt-4 space-y-6">
              <Link href={`/dashboard/website/${site.id}`} className="btn-secondary">Open as client</Link>
              <SiteAdminForm site={site} ownerEmail={hidden ? "" : email} fieldDefs={serializeFieldDefs(site.field_defs)} />
              <div className="border-t border-ink-border pt-4">
                <h3 className="mb-2 font-mono text-xs uppercase tracking-wider text-cream-dim">Access codes</h3>
                <ul className="mb-3 space-y-1 text-sm text-cream-dim">
                  {codeList.filter((c) => c.site_id === site.id).map((c) => (
                    <li key={c.id} className="flex items-center justify-between">
                      <span className={c.revoked ? "line-through" : ""}>
                        QP-····-····-{c.code_hint} {c.label && `· ${c.label}`}
                        {c.last_used_at && ` · used ${new Date(c.last_used_at).toLocaleDateString("en-GB")}`}
                      </span>
                      {!c.revoked && (
                        <form action={revokeAccessCode.bind(null, c.id)}><button className="btn-ghost text-xs text-red-600">Revoke</button></form>
                      )}
                    </li>
                  ))}
                </ul>
                <AccessCodeForm siteId={site.id} />
              </div>
              <form action={deleteSite.bind(null, site.id)}>
                <button className="btn-ghost text-xs text-red-600">Delete site and all its data</button>
              </form>
            </div>
          </details>
        );
      })}
    </div>
  );
}
