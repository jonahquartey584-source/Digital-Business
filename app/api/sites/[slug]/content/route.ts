import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CORS_HEADERS, getPublicProducts, getPublicSite } from "@/lib/website/public";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/** Public, read-only: the live content of a client's website. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const headers = { ...CORS_HEADERS, "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60" };
  if (!isSupabaseConfigured) return Response.json({ error: "unavailable" }, { status: 503, headers });

  const site = await getPublicSite(slug);
  if (!site) return Response.json({ error: "not_found" }, { status: 404, headers });

  const products = await getPublicProducts(site.id);
  return Response.json(
    { site: { name: site.name }, content: site.content, products, updated_at: site.updated_at },
    { headers }
  );
}
