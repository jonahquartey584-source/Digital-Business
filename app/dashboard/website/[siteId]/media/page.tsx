import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { getAccessibleSite } from "@/lib/website/access";
import { MediaUploadForm } from "@/components/website-forms";
import { deleteSiteMedia } from "@/lib/website/actions";
import type { SiteMedia } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

export default async function MediaPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  if (!(await getAccessibleSite(siteId))) notFound();
  const { data } = await createAdminClient()
    .from("site_media").select("*").eq("site_id", siteId).order("created_at", { ascending: false });
  const media = (data as SiteMedia[]) ?? [];

  return (
    <div className="space-y-6">
      <MediaUploadForm siteId={siteId} />
      <div className="grid gap-4 sm:grid-cols-3">
        {media.map((m) => (
          <div key={m.id} className="card overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.url} alt={m.filename} className="h-40 w-full object-cover" />
            <div className="space-y-2 p-3">
              <p className="truncate text-xs text-cream-dim">{m.filename}</p>
              <input readOnly className="input text-xs" value={m.url} />
              <form action={deleteSiteMedia.bind(null, siteId, m.id)}>
                <button className="btn-ghost text-xs text-red-400">Delete</button>
              </form>
            </div>
          </div>
        ))}
        {media.length === 0 && <p className="text-sm text-cream-dim">No images uploaded yet.</p>}
      </div>
    </div>
  );
}
