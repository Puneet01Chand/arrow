# Razorpay Test Mode integration

Implementation and verification record: 18 November 2026. This checkout rejects Live Mode keys. No live payments or automatic dispatch are enabled.

## Existing architecture

Next.js App Router, React, the existing Google customer session, Firebase Realtime Database workspace, cart and order models, server coupon/delivery rules, and Firebase ETag transactions are reused. ImageKit is unchanged. No replacement catalogue, checkout, database, or order manager was added. No old Razorpay source was present in this repository.

## Local setup

The supplied test keys were saved in ignored `.env.local`; a random 32-byte webhook signing secret was generated there. Values are not committed or printed. Empty placeholders are in `.env.example`:

- `RAZORPAY_KEY_ID` — must begin with `rzp_test_`.
- `RAZORPAY_KEY_SECRET` — server only.
- `RAZORPAY_WEBHOOK_SECRET` — server only, at least 32 characters; use exactly the same value in the Razorpay Test Mode webhook configuration.

Existing Firebase service-account/database and Google sign-in configuration are still required. Missing configuration produces an actionable server error; there is no mock persistence fallback. Restart the dev server after changing environment variables. Use Node 22, `npm install`, then `npm run dev`. The official Checkout script is loaded only when starting payment.

Use designated test products when exercising checkout. This application's Firebase configuration restricts the allowed project/database. Inventory is not tracked. Test captures finalize the shopper's cart; they are not business revenue and must not trigger dispatch.

## Customer flow

1. Add a product and selected variant to the existing bag.
2. Open `/checkout`, sign in with Google, enter delivery details, and select delivery.
3. Acknowledge Test Mode and press **Pay now · Test Mode**.
4. The server quotes current products, coupons and delivery in INR/paise, creates an internal pending order and creates the Razorpay order.
5. The browser opens official Checkout using the server order ID and public test key. The secret remains server-only.
6. The callback verifies its HMAC against the saved gateway order. The server independently fetches payment and order status. Only a fully captured payment on the matching paid order can be marked paid and finalize the cart.
7. Authorized payments show **awaiting capture**, not success. Use **Check payment status** after capture. Configure automatic capture in Razorpay Test Mode; this implementation does not silently capture authorized transactions itself.
8. Dismissal/failure preserves the bag and details. A session-storage recovery reference contains only the request/order reference and user ID; delivery details stay in the existing server order. On return, the same shopper cookie and authenticated customer can recover the order and query its gateway status.

The previous `/api/cart` unpaid `checkout` action is disabled so it cannot bypass payment verification. Existing order history is preserved. Admin legacy imports cannot manufacture payment records.

## API routes (all POST)

| Route | Purpose |
| --- | --- |
| `/api/razorpay/order` | Authenticated, same-origin, server-priced order creation/reuse. Body: `requestId`, `checkoutDetails`. |
| `/api/razorpay/verify` | Authenticated callback verification. Body: `internalOrderId`, `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`. |
| `/api/razorpay/status` | Authenticated recovery/reconciliation. Body: `internalOrderId`, or the remembered `requestId`. |
| `/api/razorpay/cancel` | Reconcile gateway status before recording a Checkout dismissal. Body: `internalOrderId`. |
| `/api/razorpay/webhook` | Public server-to-server endpoint, bounded raw body, HMAC verification and `x-razorpay-event-id`. No browser session or Origin required. |

Routes use Next.js's default Node runtime. Explicit `runtime` segment configuration is incompatible with this installed version's Cache Components setup. Responses are private/no-store. API errors never return SDK headers, keys or secrets.

## Payment and cart integrity

- Pending orders live in the existing `orders` array; payment status is separate from fulfilment status.
- Firebase ETag transactions serialize internal order allocation, payment changes and cart finalization.
- Inventory tracking is disabled. Active products can be ordered regardless of old stock values; no stock is reserved or deducted. Repeated submissions for the same cart/customer reuse the internal/gateway order.
- A retry revalidates current prices, discounts and active product/variant identity. Changing the cart/details requires a new request.
- No gateway API calls run inside a Firebase transaction callback, which may retry.
- An uncertain gateway-create response is recovered by the exact unique receipt and application notes. The app never blindly repeats a potentially successful Orders POST. If the provider cannot confirm creation, the pending record remains and support must reconcile it; no success is fabricated.
- Callbacks, status checks and webhook processing converge on the same idempotent state transition. Event IDs are retained per order (latest 100); captured payment/cart-finalization flags prevent replayed events from clearing a new cart even after event-ID retention expires.
- Older failed/authorized events cannot downgrade captured payments. Gateway reconciliation prefers an existing captured payment over failed attempts.
- Purchase completion removes only bought quantities from the current cart, preserving later additions.
- Legacy payment records are migrated from `stockDeducted` to `cartFinalized` when read. Historical review flags are preserved for manual reconciliation; removing inventory never silently approves an old flagged order.
- Manually changing fulfilment status never performs capture, refund, dispatch. Test Mode records are explicitly labelled and excluded from paid revenue.

## Vercel deployment steps (not performed)

The user requested local implementation and deployment instructions only. No Vercel account, environment settings, or deployment was accessed or changed.

1. Deploy this source with its lockfile and Node 22 engine.
2. In the intended Vercel project's Environment Variables, set the three Razorpay variables above using **Test Mode values only**. Retain the existing Firebase/Google/session configuration. Do not use `NEXT_PUBLIC_` for any secret.
3. Redeploy after setting the variables.
4. On the store's Vercel deployment, the webhook route will be:

   `https://<your-aerovate-site>.vercel.app/api/razorpay/webhook`

   Confirm that this is still the project's production domain before configuring Razorpay. If the project uses another/custom domain, use that deployment's HTTPS origin plus `/api/razorpay/webhook`. There is no hardcoded domain in application code. The new route is not claimed deployed or publicly verified.
5. Ensure deployment protection does not block this server-to-server endpoint. Do not disable customer/admin authentication. A browser GET to this POST-only route should return 405; unsigned POST should return 400 when configured.
6. In Razorpay Dashboard, select **Test Mode** → Webhooks → Add webhook. Set the HTTPS route URL, paste the same local/generated `RAZORPAY_WEBHOOK_SECRET` into its Secret field, and subscribe to `payment.authorized`, `payment.captured`, `payment.failed`, and `order.paid`.
7. Make a simulated payment and inspect a genuine webhook delivery. Confirm a 2xx response only after a valid signed event is processed and the expected order/payment/cart result appears in admin. Replay it and confirm no duplicate cart finalization. This step remains required before declaring delivered webhooks verified.
8. Enable automatic capture in Razorpay Test Mode if desired; otherwise authorized payments remain awaiting capture until captured through the dashboard.

Do not put the webhook secret in the URL. No ngrok URL is needed for the deployed webhook.

## Test methods and admin checks

Official test methods: [UPI test IDs](https://razorpay.com/docs/payments/payments/test-upi-details) and [test cards](https://razorpay.com/docs/payments/payments/test-card-details).

- Where Razorpay exposes a UPI ID field, use `success@razorpay` or `failure@razorpay`. Never scan a QR with a real banking app or use Live Mode to make a test pass. The currently observed desktop test Checkout offered UPI QR rather than a collect/VPA field, so actual UPI success/failure has not been verified here.
- Razorpay's documented Visa test card is `4100 2800 0000 1007`; use a random CVV and a future expiry. Follow its mock authentication success/failure screen. Never save cards during testing.
- Closing Checkout before authorization exercises dismissal; Razorpay documents a Test Mode UPI cancellation limitation, so that is not proof of live UPI cancellation semantics.
- Admin → Orders displays payment state and Test Mode label alongside fulfilment state, with gateway order/payment IDs and payment timestamps in **View order**. Verify the purchased cart quantities are finalized exactly once and test revenue excluded.

## Verification record

- Real Razorpay Test API credentials: authenticated successfully.
- Real provider-only Test Checkout: a ₹1 INR simulated netbanking payment returned a valid server-verified callback signature and payment status `captured`. A separate documented Razorpay test-card attempt also returned a provider-confirmed `failed` payment. These isolated checks did not create Firebase store orders or modify stock. It is not proof of the authenticated full-store Google sign-in → payment → Firebase flow.
- Local production HTTP checks: payment endpoints reject unsigned customers (401), cross-origin creation (403), and invalid webhook HMAC (400). A locally signed unsupported event returned 200/ignored. This is a local synthetic signature test, not a real Razorpay webhook delivery.
- Automated payment tests: 25 passed; existing Firebase commerce/banner/cart tests: 74 passed; customer-auth/runtime tests: 14 passed.
- Automated tests cover server pricing/delivery/coupons, invalid input, ownership, idempotency, gateway timeouts and receipt recovery, concurrent repeated requests, inventory-free active products, legacy receipt migration, signatures/raw bytes, abandoned checkout reconciliation, cancellation/failure, delayed/repeated webhook handling, and exclusion of test records from revenue.
- TypeScript, ESLint and the production build are part of the final verification.
- Genuine deployed webhook delivery and a complete authenticated store payment remain unverified until deployment and an authenticated test customer session are available.
- Existing Next.js 16.4.0 security advisories are still reported by the build; apply the separately prepared security update before production rollout. `npm audit` reports existing dependency findings; Razorpay/axios did not appear among the audit findings.

## Changed files

New: `src/types/payment.ts`; `src/lib/order-payment.ts`; `src/lib/payment-recovery.ts`; `src/lib/razorpay{,-commerce,-route,-server,-service,-signatures}.ts`; five `src/app/api/razorpay/*/route.ts` routes; `src/components/storefront/use-razorpay-payment.ts`; `src/components/admin/order-payments.css`; `tests/razorpay-payments.test.mjs`; this document.

Modified: `.env.example`; ignored `.env.local`; `package.json`/lockfile; `src/types/local-store.ts`; `src/lib/local-validation.ts`; `src/lib/cloud-commerce.ts`; `src/app/api/cart/route.ts`; `src/components/local/local-store.tsx`; `src/components/storefront/checkout-view.tsx`; `src/components/admin/{orders-manager,dashboard,settings}.tsx`; `tests/customer-auth.test.mjs`.

Run checks: `npm run test:payments`, `npm run test:firebase`, `npm run test:customer-auth`, `npm run lint`, `npx tsc --noEmit`, `npm run build` (Node 22).

Reference implementation follows [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps), [Orders API](https://razorpay.com/docs/api/orders/create), and [webhook validation/idempotency](https://razorpay.com/docs/webhooks/validate-test).
