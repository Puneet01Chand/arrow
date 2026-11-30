import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { CatalogueError } from "./cloud-catalogue";
import { firebaseDatabaseUrlMatches } from "./firebase-database-url";

/** True when every server-side Firebase variable is present (values are validated on use). */
export function firebaseConfigured() {
  return !!(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_DATABASE_URL);
}
export function firebaseConfiguration() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const databaseURL = process.env.FIREBASE_DATABASE_URL?.replace(/\/$/, "");
  if (!projectId || !clientEmail || !privateKey || !databaseURL) throw new CatalogueError("Firebase is not configured. Set the server-side Firebase environment variables.", 503);
  // Never send service-account credentials anywhere but this project's own Realtime Database.
  if (!/^[a-z0-9-]{4,40}$/.test(projectId) || !firebaseDatabaseUrlMatches(projectId, databaseURL)) throw new CatalogueError("The Firebase project or database URL does not match this website.", 503);
  return { projectId, clientEmail, privateKey, databaseURL };
}
/** Root node for this store's records, so one Firebase project never mixes two stores. */
export const DATABASE_ROOT = "aerovateCatalogue";
export function firebaseAdminApp() {
  const config = firebaseConfiguration();
  return getApps().find(app => app.name === "aerovate-catalogue") ?? initializeApp({ credential: cert(config), databaseURL: config.databaseURL, projectId: config.projectId }, "aerovate-catalogue");
}
export async function databaseRequest(init: RequestInit = {}, path = "") {
  if (path && !/^carts\/[a-f0-9]{32}$/.test(path) && !["products", "categories", "categoriesInitialized", "banner", "bannerManager"].includes(path)) throw new CatalogueError("Invalid database location.");
  const config = firebaseConfiguration();
  const app = firebaseAdminApp();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const token = await Promise.race([
    app.options.credential!.getAccessToken(),
    new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new CatalogueError("Firebase authentication timed out. Please retry.", 504)), 15_000); }),
  ]).finally(() => { if (timer) clearTimeout(timer); });
  return fetch(`${config.databaseURL}/${DATABASE_ROOT}${path ? `/${path}` : ""}.json`, {
    ...init,
    headers: { ...Object.fromEntries(new Headers(init.headers)), Authorization: `Bearer ${token.access_token}` },
    cache: "no-store", signal: AbortSignal.timeout(15_000),
  });
}
