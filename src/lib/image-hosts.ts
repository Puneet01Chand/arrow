// Where catalogue and banner images may come from.
//
// 1. Site-local artwork shipped in /public (the starter catalogue and banners).
// 2. This store's ImageKit account, which receives admin uploads.
//
// NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT is a public delivery URL, not a secret; it
// lets browser code recognise this store's uploads. Without it, any ImageKit
// account is accepted on the client and the server still checks uploads
// against IMAGEKIT_URL_ENDPOINT.
const ENDPOINT_PATTERN = /^https:\/\/ik\.imagekit\.io\/[A-Za-z0-9_-]+$/;

export function imageKitEndpoint(): string {
  const value = (process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT || process.env.IMAGEKIT_URL_ENDPOINT || "").replace(/\/+$/, "");
  return ENDPOINT_PATTERN.test(value) ? value : "";
}

/** True for an https URL on ik.imagekit.io (this store's account when it is configured). */
export function isImageKitUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "ik.imagekit.io" || url.port || url.username || url.password) return false;
    const endpoint = imageKitEndpoint();
    return endpoint ? value.startsWith(`${endpoint}/`) : /^\/[A-Za-z0-9_-]+\/./.test(url.pathname);
  } catch {
    return false;
  }
}

/** Any ImageKit delivery URL; used only to decide whether next/image may optimise it. */
export function isImageKitHost(value: string): boolean {
  return value.startsWith("https://ik.imagekit.io/");
}

/** Artwork bundled with the site, e.g. /catalogue/ar-no-3-court.webp. */
export function isLocalImage(value: string): boolean {
  return value.length <= 300 && !value.includes("..") && /^\/(?:catalogue|banners|images|brand)\/[a-z0-9][a-z0-9/_-]*\.(?:webp|png|jpe?g|avif|svg)$/.test(value);
}
