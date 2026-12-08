import { notFound } from "next/navigation";
import { getAccessibleSite } from "@/lib/website/access";
import { ShopAdminPassword } from "@/components/shop-admin-password";

export const dynamic = "force-dynamic";

export default async function ConnectPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const access = await getAccessibleSite(siteId);
  if (!access) notFound();
  const { site, viewer } = access;
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "https://your-domain";

  return (
    <div className="space-y-4">
      {site.staff_url && <ShopAdminPassword siteId={site.id} />}
      <div className="card space-y-2 p-6">
        <h2 className="font-display text-lg font-bold text-cream">Connected to your website</h2>
        <p className="text-sm text-cream-dim">
          Your website pulls its details, opening hours, products and announcement from here, so changes you save go live without touching the site itself.
        </p>
      </div>
      {viewer.isAdmin && (
        <div className="card space-y-3 p-6">
          <h2 className="font-display text-lg font-bold text-cream">Embed code (Qp Digital only)</h2>
          <p className="text-sm text-cream-dim">
            Add before &lt;/body&gt; on the site, then mark up elements with <code>data-qp=&quot;phone&quot;</code>,{" "}
            <code>data-qp-href=&quot;email&quot; data-qp-prefix=&quot;mailto:&quot;</code>, <code>data-qp-src=&quot;logo_url&quot;</code>,{" "}
            <code>data-qp-show=&quot;key&quot;</code>, a <code>&lt;div data-qp-products&gt;&lt;template&gt;…&lt;/template&gt;&lt;/div&gt;</code>{" "}
            catalogue (template fields use <code>data-qp-p=&quot;name|price|description|image|category|availability&quot;</code>),{" "}
            <code>&lt;div data-qp-announcement&gt;</code>, and <code>&lt;form data-qp-enquiry&gt;</code> with name/email/phone/message inputs.
          </p>
          <pre className="overflow-x-auto rounded-lg bg-ink p-3 text-xs text-gold-200">{`<script src="${origin}/qp-site.js" data-site="${site.slug}" defer></script>`}</pre>
        </div>
      )}
    </div>
  );
}
