import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, validAdminSession } from "@/lib/admin-session";
import { imageKitConfiguration, uploadImage } from "@/lib/imagekit";
import { ImageUploadError, readUploadForm, validateUploadedImage } from "@/lib/image-upload-validation";

// Cache Components uses the default Node.js runtime; explicit runtime config is unsupported.
const attempts = new Map<string, { count: number; until: number }>();
function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}
export async function POST(request: NextRequest) {
  if (!validAdminSession(request.cookies.get(ADMIN_COOKIE)?.value))
    return json({ error: "Your admin session has expired. Sign in again before uploading." }, 401);
  if (request.headers.get("origin") !== request.nextUrl.origin)
    return json({ error: "Invalid request origin." }, 403);
  if (!imageKitConfiguration())
    return json({ error: "Image uploading is not configured. Set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT on the server." }, 503);
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const key = request.cookies.get(ADMIN_COOKIE)!.value;
  const attempt = attempts.get(key);
  if ((attempt?.count ?? 0) >= 30) return json({ error: "Upload limit reached. Please try again in 10 minutes." }, 429);
  if (attempts.size >= 1000 && !attempt) return json({ error: "Uploads are busy. Please try again shortly." }, 429);
  attempts.set(key, { count: (attempt?.count ?? 0) + 1, until: attempt?.until ?? now + 600_000 });
  try {
    const form = await readUploadForm(request);
    const file = form.get("file");
    const kind = form.get("kind");
    if (!(file instanceof File) || form.getAll("file").length !== 1 || (kind !== "product" && kind !== "banner" && kind !== "category"))
      return json({ error: "Choose one image and a valid upload destination." }, 400);
    const { buffer, extension } = await validateUploadedImage(file);
    return json(await uploadImage(buffer, extension, kind));
  } catch (error) {
    if (error instanceof ImageUploadError) return json({ error: error.message }, error.status);
    // Never send provider errors, credentials, request headers, or stack traces to the browser.
    return json({ error: "ImageKit could not save this image. Check the server configuration or try again." }, 502);
  }
}
