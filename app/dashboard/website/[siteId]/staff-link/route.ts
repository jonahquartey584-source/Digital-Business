import { createHmac, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getAccessibleSite } from "@/lib/website/access";

export const dynamic = "force-dynamic";

/**
 * "Open your shop admin": signs the client straight in to their separate admin
 * page, no code or password. Only a signed-in owner (or Qp Digital admin) gets
 * here, and the link we send them to is signed with the key shared with that
 * page (STAFF_ADMIN_KEY), valid for one minute and one use.
 */
export async function GET(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const access = await getAccessibleSite(siteId);
  if (!access) return NextResponse.redirect(new URL("/login", request.url));

  const { site } = access;
  const key = process.env.STAFF_ADMIN_KEY;
  if (!site.staff_url) return NextResponse.redirect(new URL(`/dashboard/website/${siteId}`, request.url));

  const origin = new URL(site.staff_url).origin;
  if (!key) return NextResponse.redirect(site.staff_url); // falls back to the normal sign-in page

  const exp = String(Date.now() + 60_000);
  const nonce = randomBytes(16).toString("hex");
  const sig = createHmac("sha256", key).update(`sso:${exp}:${nonce}`).digest("hex");
  return NextResponse.redirect(`${origin}/api/staff/sso?exp=${exp}&n=${nonce}&sig=${sig}`, {
    headers: { "Cache-Control": "no-store" },
  });
}
