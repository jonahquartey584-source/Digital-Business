// Remembers this device for a signed-in member (POST) or forgets it (DELETE).
// The cookie is signed, HttpOnly, and lasts a year; see _shared.mts.

import type { Config, Context } from "@netlify/functions";
import { getUser } from "@netlify/identity";
import { DEVICE_CLEAR_COOKIE, deviceSetCookieHeader, json } from "./_shared.mts";

export default async (req: Request, _context: Context) => {
  if (req.method === "DELETE") {
    return new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Set-Cookie": DEVICE_CLEAR_COOKIE },
    });
  }
  if (req.method !== "POST") return json(405, { status: "error", message: "Method not allowed" });

  const user = await getUser().catch(() => null);
  if (!user?.email) return json(401, { status: "error", message: "Please sign in again." });
  return new Response(JSON.stringify({ status: "ok" }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Set-Cookie": deviceSetCookieHeader(user.email) },
  });
};

export const config: Config = { path: "/api/member-device" };
