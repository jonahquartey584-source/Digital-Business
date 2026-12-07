import Link from "next/link";
import { redirect } from "next/navigation";
import { listAccessibleSites } from "@/lib/website/access";

export const dynamic = "force-dynamic";

export default async function WebsiteIndexPage() {
  const { viewer, sites } = await listAccessibleSites();
  if (!viewer) redirect("/login");

  if (sites.length === 1 && !viewer.isAdmin) redirect(`/dashboard/website/${sites[0].id}`);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-cream">Your website</h1>
        {viewer.isAdmin && (
          <Link href="/dashboard/website/admin" className="btn-secondary">Manage all clients</Link>
        )}
      </div>

      {sites.length === 0 ? (
        <div className="card p-6">
          <p className="text-cream">No website is linked to your account yet.</p>
          <p className="mt-2 text-sm text-cream-dim">
            If Qp Digital built your website, ask us for your access code, then enter it at{" "}
            <Link href="/access" className="text-gold-300 hover:underline">/access</Link>.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sites.map((s) => (
            <Link key={s.id} href={`/dashboard/website/${s.id}`} className="card block p-6 hover:border-gold-600/60">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-cream">{s.name}</h2>
                <span className={s.status === "active" ? "badge-success" : "badge-warning"}>{s.status}</span>
              </div>
              <p className="mt-1 text-sm text-cream-dim">{s.domain ?? s.slug}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
