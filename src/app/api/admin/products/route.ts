import { invalidatePublicCatalogue } from "@/lib/public-catalogue";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, validAdminSession } from "@/lib/admin-session";
import { CatalogueError } from "@/lib/cloud-catalogue";
import { getFirebaseProducts, writeFirebaseProducts } from "@/lib/firebase-products";
function json(body: object, status = 200) { return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } }); }
function authorized(request: NextRequest) { return validAdminSession(request.cookies.get(ADMIN_COOKIE)?.value); }
function failure(error: unknown) { return json({ error: error instanceof CatalogueError ? error.message : "The product database could not be reached. Please retry. Your form has been kept." }, error instanceof CatalogueError ? error.status : 502); }
export async function GET(request: NextRequest) {
  if (!authorized(request)) return json({ error: "Sign in as an administrator to manage products." }, 401);
  try { return json({ products: await getFirebaseProducts() }); } catch (error) { return failure(error); }
}
export async function POST(request: NextRequest) {
  if (!authorized(request)) return json({ error: "Your admin session has expired. Sign in again before saving." }, 401);
  if (request.headers.get("origin") !== request.nextUrl.origin) return json({ error: "Invalid request origin." }, 403);
  if (!request.headers.get("content-type")?.includes("application/json")) return json({ error: "Send product data as JSON." }, 415);
  // Bound streamed bodies as well as Content-Length; imports may include legacy images.
  const reader = request.body?.getReader();
  if (!reader) return json({ error: "Product data is required." }, 400);
  try {
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > 2_000_000) { await reader.cancel(); return json({ error: "Product data is too large. Use ImageKit URLs for images." }, 413); } chunks.push(value); }
    let command: unknown;
    try { command = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return json({ error: "Product data is not valid JSON." }, 400); }
    const products = await writeFirebaseProducts(command);
    invalidatePublicCatalogue();
    return json({ products });
  } catch (error) { return failure(error); }
  finally { reader.releaseLock(); }
}
