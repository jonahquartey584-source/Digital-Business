import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAdminEmail } from "@/lib/admin";
import type { ClientSite } from "@/lib/supabase/types";

export interface SiteViewer {
  userId: string;
  email: string | null;
  isAdmin: boolean;
}

export async function getViewer(): Promise<SiteViewer | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { userId: user.id, email: user.email ?? null, isAdmin: isAdminEmail(user.email) };
}

/** Sites the signed-in user may open: their own, or every site for Qp Digital admins. */
export async function listAccessibleSites(): Promise<{ viewer: SiteViewer | null; sites: ClientSite[] }> {
  const viewer = await getViewer();
  if (!viewer) return { viewer: null, sites: [] };

  // Admins see everything (service role — RLS only exposes a user's own sites).
  const db = viewer.isAdmin ? createAdminClient() : await createClient();
  let query = db.from("client_sites").select("*").order("name");
  if (!viewer.isAdmin) query = query.eq("owner_id", viewer.userId);
  const { data } = await query;
  return { viewer, sites: (data as ClientSite[]) ?? [] };
}

/**
 * Loads one site if the signed-in user owns it (or is an admin). Returns
 * null otherwise — callers should notFound()/redirect, never reveal whether
 * the id exists.
 */
export async function getAccessibleSite(
  siteId: string
): Promise<{ viewer: SiteViewer; site: ClientSite } | null> {
  const viewer = await getViewer();
  if (!viewer) return null;
  if (!/^[0-9a-f-]{36}$/i.test(siteId)) return null;

  const admin = createAdminClient();
  const { data } = await admin
    .from("client_sites")
    .select("*")
    .eq("id", siteId)
    .maybeSingle<ClientSite>();
  if (!data) return null;
  if (!viewer.isAdmin && data.owner_id !== viewer.userId) return null;
  return { viewer, site: data };
}
