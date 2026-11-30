# Firebase Realtime Database workspace

All editable commerce data lives under `/aerovateCatalogue` in Realtime Database (not Firestore): ordered products, the promotional banner, coupons, saved order selections, order ownership and session-scoped carts. ImageKit stores image files; Firebase stores their URLs. Existing admin login and the public/admin visual design are retained.

## Server setup

Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, and `FIREBASE_DATABASE_URL` in ignored `.env.local` and the matching Vercel environment. Restart/redeploy after changes. Use Aerovate's own Firebase project; the database URL must belong to `FIREBASE_PROJECT_ID` (checked in `src/lib/firebase-database-url.ts`). Existing `ADMIN_SESSION_SECRET` signs admin and separately scoped shopper cookies. Rotating it invalidates both kinds of session. No Firebase browser SDK, Firebase Auth or Firebase Storage is required.

The official Admin SDK obtains OAuth credentials. The REST database client performs no-store reads and conditional ETag writes. Every product, workspace and cart mutation shares the same transaction boundary, so a concurrent product save cannot erase a cart, banner, coupon or order update. Requests have bounded body sizes, connection timeouts and transaction retries. The root currently has an 8 MB application limit, with 200 products, 100 coupons, 500 order records and 200 lines per cart. This is suitable for the current small catalogue; a larger shop should partition records and implement multi-location transaction design.

Keep direct client database rules denied (`firebase/database.rules.json`). The existing live rules were verified to deny public read/write. Public clients communicate only with the Next.js API; service-account keys never reach browser bundles or responses.

## Privacy and endpoints

- `GET /api/store`: active products, public banner, this shopper's cart, its applied coupon and its owned orders. Other coupon codes and shopper records are excluded.
- `POST /api/cart`: add/set/remove lines, apply/remove coupon, import the previous cart once, clear this bag, or save checkout selection. Same-origin JSON requests are required.
- `GET/POST /api/admin/workspace`: protected banner, coupon and order management and workspace import. Existing signed admin session required; mutations also require same origin.
- `GET/POST /api/admin/products`: existing protected catalogue API. Public `/api/products` remains active-products-only.

A signed HTTP-only SameSite=Lax shopper cookie identifies an anonymous 30-day session. HTTPS deployments set Secure. Cart IDs/owners supplied by the client are ignored; the server derives identity from the verified cookie. Carts are private per shopper session, not one public/shared bag. There is no shopper account login or cross-device cart recovery. Losing/expiring the cookie loses access to the old guest cart/history; signing into the admin does not grant a public caller another shopper's identity. Stale carts are pruned after 30 days; order ownership remains.

Cart commands have retry IDs; add retries cannot double-increment the bag. Checkout has a stable retry ID and deterministic order ID: a lost response can be retried without creating a second order or decrementing stock twice. Prices, totals, coupons, date validity, product status, variant quantities and stock are checked from current Firebase data. Stock deduction, order creation/ownership and bag clearing commit together. A competing shopper cannot oversell the same stock. Order status changes do not automatically restore inventory or trigger dispatch/payment.

There is no payment gateway, address collection, shipping or paid-order fulfillment. Checkout continues to save an unpaid selection, now in the database with shared stock updates; existing disclaimers remain visible. Administrator-created coupons are checked by the server, not trusted from browser totals.

POST commands have a bounded per-instance 120/minute limiter. For a public production launch, replace it with a shared rate limiter/abuse protection and add a real payment/fulfillment workflow; this is not a distributed abuse guarantee.

## Migration and storage

Admin → Products → **Import existing browser products** imports missing product slugs without replacing database records. Admin → Settings → **Import browser workspace** similarly imports missing coupons and orders and initializes the banner only if it is absent. Run from the original browser used to edit the website. Imported legacy orders remain admin-only because their previous records have no verified shopper ownership. Imports do not deduct inventory again.

The previous snapshot is retained in `aerovate-workspace-backup-v1`; the earlier product backup remains supported. The original browser cart imports into that shopper's private session once, without overwriting an existing remote bag. A migrated cart cannot be resurrected by reloading an old browser snapshot after checkout/clear.

Local storage is now only a migration backup. Live state is loaded from Firebase, refreshed on focus and every 30 seconds while visible, and immediately updated after confirmed mutations. It does not silently fall back to writing browser state. Failed writes preserve forms and report an error. The former reset action now clears only this private shopping bag and its coupon; it never resets shared products, promotions, banners or orders, and never deletes ImageKit files.

New product/banner uploads use the existing protected ImageKit endpoint. Importing an older embedded banner image converts it to ImageKit before storing its URL. Existing remote product photographs remain supported. The current promotional banner's original artwork has also been uploaded to ImageKit without changing its appearance.

## Verification

`npx tsc --noEmit`, `npm run lint`, `npm run test:firebase`, `npm run test:local`, `npm run test:uploads`, `npm run test:admin`, `npm run build`.

The commerce tests cover session signatures, cart/order privacy, retries, checkout totals, competing stock requests, invalid/disabled coupons and idempotent migration. Live API checks create an isolated temporary product/coupon and two independent shopper sessions, verify persistence/checkout/idempotency/stock protection, then conditionally remove only those temporary records. Existing records and inventory are preserved.
