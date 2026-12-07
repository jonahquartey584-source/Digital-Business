import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { getAccessibleSite } from "@/lib/website/access";
import { deleteEnquiry, setEnquiryStatus } from "@/lib/website/actions";
import type { SiteEnquiry } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

const BADGE = { new: "badge-gold", in_progress: "badge-warning", done: "badge-success" } as const;

export default async function EnquiriesPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  if (!(await getAccessibleSite(siteId))) notFound();

  const { data } = await createAdminClient()
    .from("site_enquiries")
    .select("*")
    .eq("site_id", siteId)
    .order("created_at", { ascending: false })
    .limit(200);
  const enquiries = (data as SiteEnquiry[]) ?? [];

  if (enquiries.length === 0) {
    return <div className="card p-6 text-sm text-cream-dim">No enquiries yet. Messages from your website&apos;s contact form appear here.</div>;
  }

  return (
    <div className="space-y-3">
      {enquiries.map((e) => (
        <div key={e.id} className="card space-y-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-cream">{e.name} {e.subject && <span className="text-cream-dim">· {e.subject}</span>}</p>
            <span className={BADGE[e.status]}>{e.status.replace("_", " ")}</span>
          </div>
          <p className="text-xs text-cream-dim">
            {new Date(e.created_at).toLocaleString("en-GB")}
            {e.phone && <> · <a className="text-gold-300" href={`tel:${e.phone}`}>{e.phone}</a></>}
            {e.email && <> · <a className="text-gold-300" href={`mailto:${e.email}`}>{e.email}</a></>}
          </p>
          {e.message && <p className="whitespace-pre-wrap text-sm text-cream">{e.message}</p>}
          <div className="flex gap-2">
            {e.status !== "in_progress" && (
              <form action={setEnquiryStatus.bind(null, siteId, e.id, "in_progress")}><button className="btn-ghost text-xs">In progress</button></form>
            )}
            {e.status !== "done" && (
              <form action={setEnquiryStatus.bind(null, siteId, e.id, "done")}><button className="btn-ghost text-xs">Mark done</button></form>
            )}
            <form action={deleteEnquiry.bind(null, siteId, e.id)}><button className="btn-ghost text-xs text-red-400">Delete</button></form>
          </div>
        </div>
      ))}
    </div>
  );
}
