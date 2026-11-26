import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import validation from "../.next/upload-tests/lib/image-upload-validation.js";
const { validateUploadedImage, readUploadForm, MAX_IMAGE_BYTES, MAX_UPLOAD_BODY_BYTES } = validation;

for (const [format, mime, extension] of [["jpeg", "image/jpeg", "jpg"], ["png", "image/png", "png"], ["webp", "image/webp", "webp"]]) {
  test(`accepts a fully decoded ${format} raster`, async () => {
    const bytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: "white" } }).toFormat(format).toBuffer();
    const result = await validateUploadedImage(new File([bytes], `photo.${extension}`, { type: mime }));
    assert.equal(result.extension, extension);
    assert.deepEqual(result.buffer, bytes);
  });
}
test("rejects spoofed MIME types, SVG payloads, corrupt and empty images", async () => {
  const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "white" } }).png().toBuffer();
  await assert.rejects(validateUploadedImage(new File([png], "photo.jpg", { type: "image/jpeg" })), { status: 415 });
  await assert.rejects(validateUploadedImage(new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], "photo.png", { type: "image/png" })), { status: 415 });
  await assert.rejects(validateUploadedImage(new File([png.subarray(0, 40)], "photo.png", { type: "image/png" })), { status: 415 });
  await assert.rejects(validateUploadedImage(new File([], "photo.png", { type: "image/png" })), { status: 413 });
});
test("rejects oversized files and raster dimensions", async () => {
  await assert.rejects(validateUploadedImage(new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], "large.png", { type: "image/png" })), { status: 413 });
  const large = await sharp({ create: { width: 5001, height: 5000, channels: 3, background: "white" } }).png().toBuffer();
  await assert.rejects(validateUploadedImage(new File([large], "large.png", { type: "image/png" })), { status: 415 });
});
test("accepts multipart uploads and rejects malformed or non-multipart bodies", async () => {
  const form = new FormData(); form.append("kind", "product"); form.append("file", new File(["test"], "photo.png", { type: "image/png" }));
  const result = await readUploadForm(new Request("http://localhost/upload", { method: "POST", body: form }));
  assert.equal(result.get("kind"), "product"); assert.equal(result.get("file").name, "photo.png");
  await assert.rejects(readUploadForm(new Request("http://localhost/upload", { method: "POST", body: "not multipart" })), { status: 400 });
  await assert.rejects(readUploadForm(new Request("http://localhost/upload", { method: "POST", headers: {"content-type": "multipart/form-data; boundary=broken"}, body: "invalid" })), { status: 400 });
});
test("bounds the streamed request even without a Content-Length header", async () => {
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(MAX_UPLOAD_BODY_BYTES + 1)); controller.close(); } });
  const request = new Request("http://localhost/upload", { method: "POST", headers: {"content-type": "multipart/form-data; boundary=test"}, body: stream, duplex: "half" });
  await assert.rejects(readUploadForm(request), { status: 413 });
});
