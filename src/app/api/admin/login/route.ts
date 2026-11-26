import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, SESSION_SECONDS, authConfigured, checkCredentials, createAdminSession } from "@/lib/admin-session";
// A bounded per-instance guard supplements the credential check; use a shared limiter at larger scale.
const attempts = new Map<string, { count: number; until: number }>();
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (!authConfigured()) return NextResponse.json({ error: "Admin login is not configured. Set the admin environment variables on the server." }, { status: 503 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const attempt = attempts.get(ip);
  if (attempt && attempt.count >= 8) return NextResponse.json({ error: "Too many attempts. Please try again in 15 minutes." }, { status: 429 });
  if (Number(request.headers.get("content-length") ?? 0) > 2048) return NextResponse.json({ error: "Invalid login request." }, { status: 400 });
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid login request." }, { status: 400 }); }
  if (!body || typeof body.email !== "string" || typeof body.password !== "string" || body.email.length > 254 || body.password.length > 256 || !checkCredentials(body.email, body.password)) {
    if (attempts.size > 10000) attempts.clear();
    attempts.set(ip, { count: (attempt?.count ?? 0) + 1, until: attempt?.until ?? now + 15 * 60000 });
    return NextResponse.json({ error: "The email or password is incorrect." }, { status: 401 });
  }
  attempts.delete(ip);
  const response = NextResponse.json({ ok: true });
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(ADMIN_COOKIE, createAdminSession(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: SESSION_SECONDS });
  return response;
}
