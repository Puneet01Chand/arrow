import sharp from "sharp";

// Stay below Vercel's 4.5 MB function request limit, including multipart overhead.
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_BODY_BYTES = MAX_IMAGE_BYTES + 64 * 1024;
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export class ImageUploadError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export async function readUploadForm(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;"))
    throw new ImageUploadError("Send an image using multipart form data.");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_BODY_BYTES)
    throw new ImageUploadError("Choose an image up to 4 MB.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new ImageUploadError("Choose an image to upload.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_UPLOAD_BODY_BYTES) {
        await reader.cancel();
        throw new ImageUploadError("Choose an image up to 4 MB.", 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try {
    return await new Response(Buffer.concat(chunks), {
      headers: { "Content-Type": request.headers.get("content-type")! },
    }).formData();
  } catch { throw new ImageUploadError("The upload could not be read. Please select the image again."); }
}

export async function validateUploadedImage(file: File) {
  if (!file.size || file.size > MAX_IMAGE_BYTES)
    throw new ImageUploadError("Choose a non-empty image up to 4 MB.", 413);
  if (!IMAGE_MIME_TYPES.includes(file.type))
    throw new ImageUploadError("Only JPG, PNG, and WebP images are supported.", 415);
  const buffer = Buffer.from(await file.arrayBuffer());
  try {
    const image = sharp(buffer, { limitInputPixels: 25_000_000, animated: false, failOn: "warning" });
    const metadata = await image.metadata();
    const formats = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
    const format = metadata.format as keyof typeof formats;
    if (!formats[format] || formats[format] !== file.type || !metadata.width || !metadata.height || (metadata.pages ?? 1) > 1)
      throw new Error("Unsupported image");
    // Decode the entire raster: a matching filename or MIME header alone is insufficient.
    await image.stats();
    return { buffer, extension: format === "jpeg" ? "jpg" : format };
  } catch {
    throw new ImageUploadError("This image is invalid, animated, or too large to decode. Use a static JPG, PNG, or WebP under 25 megapixels.", 415);
  }
}
