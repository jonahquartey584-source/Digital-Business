import { createAdminClient } from "@/lib/supabase/server";
import type { ClientSite, SiteProduct } from "@/lib/supabase/types";

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

export async function getPublicSite(slug: string): Promise<ClientSite | null> {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return null;
  const { data } = await createAdminClient()
    .from("client_sites")
    .select("*")
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle<ClientSite>();
  return data ?? null;
}

export async function getPublicProducts(siteId: string) {
  const { data } = await createAdminClient()
    .from("site_products")
    .select("*")
    .eq("site_id", siteId)
    .eq("visible", true)
    .order("sort_order")
    .order("created_at");
  return ((data as SiteProduct[]) ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    category: p.category,
    price: p.price,
    price_label: p.price_label ?? (p.price != null ? `£${Number(p.price).toFixed(2)}` : null),
    image: p.image_url,
    availability: p.availability,
    featured: p.featured,
  }));
}
