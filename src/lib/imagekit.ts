import "server-only";
import ImageKit, { toFile } from "@imagekit/nodejs";
import { randomUUID } from "node:crypto";

export function imageKitConfiguration() {
  const { IMAGEKIT_PUBLIC_KEY: publicKey, IMAGEKIT_PRIVATE_KEY: privateKey, IMAGEKIT_URL_ENDPOINT: endpoint } = process.env;
  if (!publicKey || !privateKey || !endpoint) return null;
  // Uploads are only accepted from an ImageKit delivery endpoint (https://ik.imagekit.io/<id>).
  if (!/^https:\/\/ik\.imagekit\.io\/[A-Za-z0-9_-]+$/.test(endpoint.replace(/\/$/, ""))) return null;
  return { publicKey, privateKey, endpoint: endpoint.replace(/\/$/, "") };
}

// Only image storage lives here. Catalogue persistence stays with the existing store.
export async function uploadImage(buffer: Buffer, extension: string, kind: "product" | "banner" | "category") {
  const configuration = imageKitConfiguration();
  if (!configuration) throw new Error("ImageKit is not configured");
  const fileName = `${randomUUID()}.${extension}`;
  const client = new ImageKit({ privateKey: configuration.privateKey, timeout: 45_000, maxRetries: 0 });
  const result = await client.files.upload({
    file: await toFile(buffer, fileName),
    fileName,
    folder: `/aerovate/${kind === "product" ? "products" : kind === "category" ? "categories" : "banners"}`,
    useUniqueFileName: true,
  });
  if (!result.url?.startsWith(`${configuration.endpoint}/`)) throw new Error("Unexpected delivery URL");
  return { url: result.url };
}
