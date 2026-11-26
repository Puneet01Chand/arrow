/** Realtime Database URLs are https://<instance>.firebaseio.com or https://<instance>.<region>.firebasedatabase.app, where the default instance starts with the project ID. */
export function firebaseDatabaseUrlMatches(projectId: string, databaseURL: string) {
  try {
    const url = new URL(databaseURL);
    if (url.protocol !== "https:" || url.port || url.username || url.password || (url.pathname !== "/" && url.pathname !== "") || url.search || url.hash) return false;
    const [instance, ...rest] = url.hostname.split(".");
    const domain = rest.join(".");
    const hosted = domain === "firebaseio.com" || /^[a-z0-9-]+\.firebasedatabase\.app$/.test(domain);
    return hosted && /^[a-z0-9-]+$/.test(instance) && instance.startsWith(projectId);
  } catch { return false; }
}
