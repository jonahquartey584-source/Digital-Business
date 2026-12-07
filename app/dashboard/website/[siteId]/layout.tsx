import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccessibleSite } from "@/lib/website/access";
import { WebsiteTabs } from "@/components/website-tabs";

export const dynamic = "force-dynamic";

export default async function SiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ siteId: string }>;
}) {
  const { siteId } = await params;
  const access = await getAccessibleSite(siteId);
  if (!access) notFound();
  const { site, viewer } = access;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-cream">{site.name}</h1>
          <p className="text-sm text-cream-dim">
            {site.domain ?? site.slug}
            {site.status === "paused" && <span className="badge-warning ml-2">Paused</span>}
          </p>
        </div>
        {viewer.isAdmin && (
          <Link href="/dashboard/website/admin" className="btn-ghost">← All clients</Link>
        )}
      </div>
      <WebsiteTabs siteId={site.id} />
      {children}
    </div>
  );
}
