// "Open shop admin" button in the Members Portal. A signed-in member (Netlify
// Identity) who owns an active purchase with an admin page is sent straight in
// to that page already signed in: no code, PIN or password to type.
//
// The link is signed with STAFF_ADMIN_KEY (HMAC-SHA256), valid for one minute
// and one use, and the admin page verifies it itself. The admin URL stays
// server-side; the browser only ever sees /api/member-admin-link?account=...

import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { getUser } from "@netlify/identity";
import { createHmac, randomBytes } from "node:crypto";
import { adminUrlFor, emailFromDeviceCookie, type ClientRecord } from "./_shared.mts";

export default async (req: Request, _context: Context) => {
  const user = await getUser().catch(() => null);
  const memberEmail = user?.email ?? emailFromDeviceCookie(req);
  if (!memberEmail) return Response.redirect(new URL("/members.html", req.url), 302);

  const account = (new URL(req.url).searchParams.get("account") ?? "").trim().toUpperCase();
  if (!account) return new Response("Missing account", { status: 400 });

  const store = getStore({ name: "clients", consistency: "strong" });
  const client = (await store.get(account, { type: "json" })) as ClientRecord | null;
  const owns =
    client &&
    client.status === "active" &&
    (client.clientEmail ?? "").trim().toLowerCase() === memberEmail.trim().toLowerCase();
  const adminUrl = owns ? adminUrlFor(client) : null;
  if (!owns || !adminUrl) return new Response("Not found", { status: 404 });

  const key = Netlify.env.get("STAFF_ADMIN_KEY") ?? "";
  if (!key) return Response.redirect(adminUrl, 302); // falls back to the page's own sign-in

  const exp = String(Date.now() + 60_000);
  const nonce = randomBytes(16).toString("hex");
  const sig = createHmac("sha256", key).update(`sso:${exp}:${nonce}`).digest("hex");
  const origin = new URL(adminUrl).origin;
  return new Response(null, {
    status: 302,
    headers: { Location: `${origin}/api/staff/sso?exp=${exp}&n=${nonce}&sig=${sig}`, "Cache-Control": "no-store" },
  });
};

export const config: Config = { path: "/api/member-admin-link" };
