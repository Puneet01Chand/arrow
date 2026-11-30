// Loads the Aerovate starter catalogue (src/data/products.ts and
// src/data/categories.ts) into Firebase Realtime Database under /aerovateCatalogue.
//
//   npm run db:seed            add starter products and categories that are missing
//   npm run db:seed -- --dry   show what would change, write nothing
//
// Existing products (matched by slug) and saved categories are never overwritten,
// and orders, carts, coupons and banners are left as they are. The data is checked
// with the store's own readers before writing, and the write is conditional on the
// database not having changed since it was read.
import { createRequire } from "node:module";
import { cert, initializeApp } from "firebase-admin/app";

const require = createRequire(import.meta.url);
const build = process.env.SEED_BUILD_DIR ?? "/tmp/aerovate-seed";
const { products } = require(`${build}/data/products.js`);
const { categories } = require(`${build}/data/categories.js`);
const { readCommerce } = require(`${build}/lib/cloud-commerce.js`);
const { firebaseDatabaseUrlMatches } = require(`${build}/lib/firebase-database-url.js`);

const dry = process.argv.includes("--dry");
const ROOT = "aerovateCatalogue";
const { FIREBASE_PROJECT_ID: projectId, FIREBASE_CLIENT_EMAIL: clientEmail, FIREBASE_DATABASE_URL: rawUrl } = process.env;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
const databaseURL = rawUrl?.replace(/\/$/, "");
if (!projectId || !clientEmail || !privateKey || !databaseURL) {
  console.error("Firebase is not configured. Set the FIREBASE_* variables in .env.local.");
  process.exit(1);
}
if (!firebaseDatabaseUrlMatches(projectId, databaseURL)) {
  console.error("FIREBASE_DATABASE_URL does not belong to FIREBASE_PROJECT_ID.");
  process.exit(1);
}

const app = initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), databaseURL, projectId });
const { access_token: token } = await app.options.credential.getAccessToken();
const url = `${databaseURL}/${ROOT}.json`;
const auth = { Authorization: `Bearer ${token}` };

const current = await fetch(url, { headers: { ...auth, "X-Firebase-ETag": "true" } });
if (!current.ok) throw new Error(`Could not read the database (${current.status}): ${await current.text()}`);
const etag = current.headers.get("etag");
const stored = await current.json();

const base = stored ?? { version: 1 };
const saved = Array.isArray(base.products) ? base.products : [];
const added = products.filter((p) => !saved.some((s) => s.slug === p.slug));
const next = { ...base, version: 1, products: [...saved, ...added] };
const seedCategories = base.categoriesInitialized !== true;
if (seedCategories) Object.assign(next, { categories: categories.map((c) => ({ ...c })), categoriesInitialized: true });
if (next.orderSequence === undefined) next.orderSequence = 0;

readCommerce(next); // throws if anything would be rejected by the store

console.log(`Database: ${databaseURL} /${ROOT}`);
console.log(`Products already saved: ${saved.length}. Adding: ${added.length}.`);
for (const p of added) console.log(`  + ${p.name}  (₹${p.price})`);
console.log(seedCategories ? `Categories: adding ${categories.length} starter categories.` : "Categories: already set up, left unchanged.");
if (!added.length && !seedCategories) {
  console.log("Nothing to do.");
  process.exit(0);
}
if (dry) {
  console.log("Dry run: nothing written.");
  process.exit(0);
}

const write = await fetch(url, {
  method: "PUT",
  headers: { ...auth, "Content-Type": "application/json", "if-match": etag },
  body: JSON.stringify(next),
});
if (write.status === 412) throw new Error("The database changed while seeding. Run the command again.");
if (!write.ok) throw new Error(`Could not write to the database (${write.status}): ${await write.text()}`);
console.log("Done.");
process.exit(0);
