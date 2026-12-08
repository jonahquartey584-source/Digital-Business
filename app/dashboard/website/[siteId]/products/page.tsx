import { notFound } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { getAccessibleSite } from "@/lib/website/access";
import { ProductForm } from "@/components/website-forms";
import { deleteProduct, setProductAvailability, setProductVisible } from "@/lib/website/actions";
import type { SiteProduct } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

const LABEL = { in_stock: "In stock", low_stock: "Low stock", out_of_stock: "Out of stock" } as const;
const NEXT = { in_stock: "low_stock", low_stock: "out_of_stock", out_of_stock: "in_stock" } as const;

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { siteId } = await params;
  const { edit } = await searchParams;
  const access = await getAccessibleSite(siteId);
  if (!access) notFound();

  const { data } = await createAdminClient()
    .from("site_products")
    .select("*")
    .eq("site_id", siteId)
    .order("sort_order")
    .order("created_at");
  const products = (data as SiteProduct[]) ?? [];
  const editing = edit ? products.find((p) => p.id === edit) ?? null : null;

  return (
    <div className="space-y-6">
      <p className="text-sm text-cream-dim">Product changes go live on your website straight away.</p>
      <ProductForm key={editing?.id ?? "new"} siteId={siteId} product={editing} />
      {editing && <Link href={`/dashboard/website/${siteId}/products`} className="btn-ghost">Cancel editing</Link>}

      <div className="card divide-y divide-ink-border">
        {products.length === 0 && <p className="p-6 text-sm text-cream-dim">No products yet.</p>}
        {products.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-4 p-4">
            {p.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image_url} alt="" className="h-14 w-14 rounded-md object-cover" />
            ) : (
              <div className="h-14 w-14 rounded-md bg-black/[0.05]" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-cream">
                {p.name} {!p.visible && <span className="badge-neutral ml-1">Hidden</span>}
                {p.featured && <span className="badge-gold ml-1">Featured</span>}
              </p>
              <p className="text-xs text-cream-dim">
                {p.category ?? "Uncategorised"} · {p.price_label ?? (p.price != null ? `£${Number(p.price).toFixed(2)}` : "No price")}
              </p>
            </div>
            <form action={setProductAvailability.bind(null, siteId, p.id, NEXT[p.availability])}>
              <button className="badge-neutral cursor-pointer" title="Click to change stock status">{LABEL[p.availability]}</button>
            </form>
            <form action={setProductVisible.bind(null, siteId, p.id, !p.visible)}>
              <button className="btn-ghost text-xs">{p.visible ? "Hide" : "Show"}</button>
            </form>
            <Link href={`/dashboard/website/${siteId}/products?edit=${p.id}`} className="btn-ghost text-xs">Edit</Link>
            <form action={deleteProduct.bind(null, siteId, p.id)}>
              <button className="btn-ghost text-xs text-red-600 hover:text-red-700">Delete</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
