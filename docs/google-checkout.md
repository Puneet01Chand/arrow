# Customer Google sign-in at checkout

Firebase Authentication signs customers in; Realtime Database remains the catalogue/cart/order database. ImageKit and admin login are unchanged.

## Configuration

Enable Google in Firebase Authentication for Aerovate's Firebase project, select a support email, and authorize the store's Vercel domain, `localhost` for development, and any production custom domain. Use the same project's web app configuration for these public build variables:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Public identifiers can be copied from Project settings → Your apps → Web app. The owner's previously supplied public configuration has been added to ignored `.env.local`. Add these variables to Vercel Production (and Preview if used), then redeploy: Next.js embeds public variables at build time. Existing server-only `FIREBASE_*` credentials are also required. Never prefix service-account secrets with `NEXT_PUBLIC_`.

The Firebase browser package and shared app packages are pinned to compatible releases to keep one app registry and support the existing Node runtime.

## Flow and security

- Browsing and bag edits do not require sign-in. `/checkout` shows **Continue with Google** and keeps the current shopping-session cookie/cart/coupon intact.
- The Firebase browser SDK uses a Google popup with in-memory persistence. After the ID token is exchanged, its temporary client session is signed out. No refresh tokens are stored in localStorage.
- `POST /api/auth/customer` checks same-origin JSON requests, verifies the token and revocation with Firebase Admin, requires a recently authenticated Google account with verified email, and issues an eight-hour HTTP-only, SameSite=Lax cookie (Secure in production).
- `GET /api/auth/customer` verifies the customer cookie including revocation; `DELETE` clears only that cookie. Neither endpoint creates or changes an admin session or cart.
- `/api/cart` requires a valid customer session before every checkout mutation. Client-provided names/UIDs/emails are ignored. The server saves `customer` and `customerAccount: {uid, name, email}` on the order. Admin order details show email and UID.
- Checkout retries retain idempotency and stock protection; a retry cannot retrieve another customer's authenticated order.
- Existing orders remain valid. Ordinary store/cart responses omit authenticated customer profile details from order history; admin order responses retain them.
- Carts remain scoped to the current browser session; cross-device account cart synchronization is not part of this change.
- Existing unpaid saved-selection behavior remains: this integration does not add payments or shipping.

## Verification

Run `npm run test:customer-auth`, `npm run test:firebase`, `npm run test:admin`, `npm run test:local`, `npx tsc --noEmit`, `npm run lint`, and `npm run build`.

Manual smoke test (local or after Vercel redeploy):

1. Add products to the bag, adjust quantities and apply a valid coupon if available.
2. Continue to checkout. Saving is disabled until signed in. Cancel Google once: the bag and coupon must remain unchanged. Retry and choose a Google account.
3. Confirm the checkout shows the Google account name/email and exactly the same quantities/totals. Reload: the customer session and bag should remain.
4. Sign out: bag remains, saving is disabled; admin session is unaffected.
5. Sign back in, acknowledge the existing payment/delivery notice, and save only when you intend to create an unpaid selection (it decrements stock). Verify its customer name, email, and UID in admin Orders.
6. Verify unauthenticated checkout API calls return 401 and `/admin` still uses its existing admin authentication.

Automated authentication tests mock the Firebase SDK: an actual Google account popup and production Firebase provider permissions must be tested manually. Do not create test orders in the production-connected database unintentionally.

## Empty Vercel authentication responses

A response such as HTTP 500 with no body is a server/function failure, not proof that a Firebase web key is missing. Check Vercel runtime logs for `/api/auth/customer`. The project pins Node `22.x` because Firebase Admin 14 requires Node 22 or newer. Customer Auth loads the SDK inside a request error boundary; signed-out session checks return JSON `{customer:null}` with status 200. Checkout also handles empty and HTML error responses without exposing JSON parser exceptions.

After deploying this fix, confirm `/api/auth/customer` returns `{customer:null}` when signed out, then test the Google button. If sign-in still fails, inspect the function log and verify both the public build variables and the server-side Firebase credentials in Production.

## Checkout details and delivery

Checkout now has three steps: customer/delivery details, standard delivery, and payment. Google login prefills the verified email (read-only) and name. Required fields are first/last name, Indian mobile number, address, city, state/union territory and six-digit PIN code. Draft address details remain in component memory; they are not written to localStorage. The examples supplied in chat are not used as customer defaults.

The approved delivery rule is ₹49 below ₹1,999 after discounts, otherwise free. The bag and checkout show this quote; the server recalculates it from current prices/coupons and saves `deliveryFee` plus normalized `checkoutDetails` on authenticated orders. Client-supplied shipping prices and totals are ignored. Legacy records without delivery details/fees remain valid. Admin order details include the contact address and delivery fee; ordinary store responses omit customer contact/address details.

Payment is still not integrated: the final step explicitly saves an unpaid order request and requires acknowledgement. No card/UPI fields or successful-payment claims are shown. Google cancellation and failure messages keep the bag unchanged, and the signed-in card says “Welcome, [name]”.

## Field feedback and phone country codes

Checkout shows a linked error summary and per-field messages, with `aria-invalid`/`aria-describedby` on controls and focus moved to the first invalid field. Validation runs for all fields on Continue and updates after an attempted submission. Native select controls retain keyboard/mobile support while custom chevrons and reserved right padding prevent duplicate or overlapping arrows.

`GET /api/checkout/location` uses Vercel's `x-vercel-ip-country` hint to preselect the editable phone dialling country. Unknown or missing hints default to India (+91). No external IP lookup, GPS prompt, IP logging or persisted location record is added. The phone selector remains manually editable; a late country hint never overwrites a manual selection or saved phone. Delivery country remains India regardless of visitor location. Valid international contact numbers are normalized to E.164 on the server using `libphonenumber-js/min`.

## Firebase Admin startup diagnostics

`AUTH_INIT_FAILED` is the application's fallback for initialization errors without an SDK error code; it does not identify missing environment variables or a specific Firebase permission by itself. The customer-session handler now records the failure stage (`sdk-import`, `app-initialization`, or `auth-initialization`), error type, a bounded/redacted message, and Node version. Raw error objects, stack traces, credentials and ID tokens are not logged or returned to customers.

The SDK loader accepts both named and default-wrapped `getAuth` exports, preserving the request error boundary and all token/session checks. This handles module interoperability differences without treating an initialization failure as a successful login.

After deploying, retry Google sign-in. If it still fails, copy the new `Customer authentication initialization failed.` entry, including its stage and redacted message. A Firebase Authentication user entry alone does not confirm the website's session-cookie exchange completed. The expanded production log identified the `ERR_REQUIRE_ESM` cause described below; other startup failures still require their specific stage and message.


## Vercel `ERR_REQUIRE_ESM` in Firebase Admin Auth

Production logs identified this startup chain: `firebase-admin@14.5.0` → `jwks-rsa@4.1.0` → `jose@6.2.12`. `jwks-rsa` loads `jose` using CommonJS `require()`, while `jose` 6 is ESM-only. The deployment rejected that load even on Node 22.23.5. A normal local Node 22 process can accept it, which is why an unrestricted local smoke check did not reproduce the production error.

`package.json` now scopes an npm override to `firebase-admin` → `jwks-rsa` → `jose@5.10.0`. This CommonJS-compatible release provides the `importJWK` and `exportSPKI` APIs used by `jwks-rsa`. Other dependency chains are not overridden. Keep the lockfile with the manifest change; remove the override only after confirming an upstream replacement works under the restricted runtime.

`npm run test:customer-auth` now also runs the actual Firebase Admin and JWKS packages in child processes with `--no-experimental-require-module`. The tests check SDK startup, rejection of forged tokens, RSA public-key conversion, valid signature verification and rejection of tampered payloads, without contacting production services. The production HTTP smoke check should run with the same flag, return `{customer:null}` when signed out, and reject an invalid token with 401 rather than fail initialization with 503.

Deploy the updated `package.json` and `package-lock.json` together and retry Google login. This local reproduction confirms the dependency failure and its fix; successful Google account selection and session-cookie creation must still be confirmed on the redeployed website.
