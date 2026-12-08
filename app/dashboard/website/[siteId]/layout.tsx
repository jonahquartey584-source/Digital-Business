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
      {site.staff_url && (
        <a
          href={`/dashboard/website/${site.id}/staff-link`}
          target="_blank"
          rel="noopener noreferrer"
          className="card mb-6 flex items-center justify-between gap-4 border-gold-600/50 p-5 hover:border-gold-400"
        >
          <div>
            <p className="font-display text-lg font-bold text-cream">Open your shop admin</p>
            <p className="text-sm text-cream-dim">
              Bookings, repair jobs, orders and customers. You're signed in automatically.
            </p>
          </div>
          <span className="btn-primary whitespace-nowrap">Open admin ↗</span>
        </a>
      )}
      <WebsiteTabs siteId={site.id} />
      {children}
    </div>
  );
}
