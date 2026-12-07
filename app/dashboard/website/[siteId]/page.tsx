import { notFound } from "next/navigation";
import { getAccessibleSite } from "@/lib/website/access";
import { ContentForm } from "@/components/website-forms";

export const dynamic = "force-dynamic";

export default async function SiteDetailsPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const access = await getAccessibleSite(siteId);
  if (!access) notFound();
  return <ContentForm site={access.site} />;
}
