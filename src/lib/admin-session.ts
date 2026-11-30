import { createHmac, timingSafeEqual, createHash } from "node:crypto";
export const ADMIN_COOKIE = "aerovate_admin";
export const SESSION_SECONDS = 8 * 60 * 60;
function signature(payload: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  return createHmac("sha256", secret).update(payload).digest("base64url");
}
export function authConfigured() {
  return !!process.env.ADMIN_EMAIL && !!process.env.ADMIN_PASSWORD && !!signature("check");
}
function equal(a: string, b: string) {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}
export function checkCredentials(email: string, password: string) {
  if (!authConfigured()) return false;
  const emailMatches = equal(email.trim().toLowerCase(), process.env.ADMIN_EMAIL!.toLowerCase());
  const passwordMatches = equal(password, process.env.ADMIN_PASSWORD!);
  return emailMatches && passwordMatches;
}
export function createAdminSession() {
  const payload = Buffer.from(JSON.stringify({ email: process.env.ADMIN_EMAIL, expires: Date.now() + SESSION_SECONDS * 1000 })).toString("base64url");
  const signed = signature(payload);
  if (!signed) throw new Error("Admin authentication is not configured");
  return `${payload}.${signed}`;
}
export function validAdminSession(token?: string) {
  if (!token || token.length > 2048 || !authConfigured()) return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return false;
    const [payload, signed] = parts;
    const expected = signature(payload);
    if (!expected || !equal(signed, expected)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.email === process.env.ADMIN_EMAIL && Number.isFinite(data.expires) && data.expires > Date.now() && data.expires <= Date.now() + SESSION_SECONDS * 1000;
  } catch { return false; }
}
