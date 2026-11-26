# Order fulfilment and receipts

Open an order from the dashboard or Orders page. The popup shows payment status independently of its two fulfilment states: **Unfulfilled** and **Fulfilled**. Existing Processing/Shipped records display as Unfulfilled; Delivered records display as Fulfilled. Cancelled payments cannot be fulfilled.

For an unfulfilled, verified captured payment, use the direct **Mark as fulfilled** button. This saves `Delivered`, so the dashboard delivered count and eligible revenue calculations continue to work. It does not charge a payment or email a customer.

**View receipt** opens a full receipt in a separate browser tab. It includes saved customer/delivery information, product names and colours, quantities, unit prices, discounts, delivery charges, totals and payment details. **Print** opens the browser print dialog. **Download PDF** generates an actual PDF with an embedded font and pagination. **Share PDF** opens the device share sheet where supported, otherwise downloads the PDF for manual attachment. No public customer-data link is created.

Both receipt HTML and PDF require an active admin session and use private, no-store responses. Existing tracking data remains stored for compatibility; tracking controls, its API and customer tracking emails have been removed. Existing team order notification emails are retained.

Verification: `npm run test:receipts`, `npm run test:admin`, `npm run test:payments`, `npx tsc --noEmit`, and lint. PDF generation libraries are server-only dependencies of the receipt route.

## Automatic customer receipt email

After a payment is captured and the order finalized, background processing sends both the existing team notification and a separate customer confirmation with the current receipt PDF attached. The customer recipient comes from the authenticated order record. No admin receipt URL or Razorpay payment ID is included in the customer message. The customer receipt has its own saved status and retry action in order details.

An immutable order snapshot and payload hash protect uncertain retries, along with the existing transaction lease and Resend idempotency keys. A changed PDF/template after an uncertain send stops for review rather than risking a duplicate. Pending, authorized, cancelled, and flagged orders do not send customer receipts. Customer email failures do not change checkout success.

The existing Resend server credentials are used. A verified sending domain and an `ORDER_EMAIL_FROM` address on that domain are required for general customer delivery; `onboarding@resend.dev` remains restricted to the Resend account owner. This feature does not send through Gmail SMTP or change deployment configuration.
