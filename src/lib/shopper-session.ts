import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { CatalogueError } from "./cloud-catalogue";
export const SHOPPER_COOKIE = "aerovate_shopper";
export const SHOPPER_SECONDS = 30 * 24 * 60 * 60;
function sign(payload: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new CatalogueError("Shopping sessions are not configured. Set ADMIN_SESSION_SECRET to a random value of at least 32 characters in the deployment environment, then redeploy.", 503);
  return createHmac("sha256", secret).update(`shopper:${payload}`).digest("hex");
}
export function readShopper(token?: string): string | null {
  if (!token || token.length > 300) return null;
  try {
    const [id, expires, signature, extra] = token.split(".");
    if (extra || !/^[a-f0-9]{32}$/.test(id) || !/^\d{13}$/.test(expires) || !/^[a-f0-9]{64}$/.test(signature)) return null;
    if (Number(expires) <= Date.now() || Number(expires) > Date.now() + SHOPPER_SECONDS * 1000) return null;
    if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(sign(`${id}.${expires}`), "hex"))) return null;
    return id;
  } catch { return null; }
}
export function createShopper() {
  const id = randomBytes(16).toString("hex");
  const payload = `${id}.${Date.now() + SHOPPER_SECONDS * 1000}`;
  return { id, token: `${payload}.${sign(payload)}` };
}
