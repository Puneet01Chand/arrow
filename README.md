# Arrow — badminton shuttlecocks and grips

The Arrow online store. The look is Arrow's own "Night Court" 3D site: the home
page is the scroll-driven React Three Fiber experience (hero, anatomy, flight,
speed guide, shop, craft, clubs), and every other store page uses the same glass
nav, footer, cart drawer, fonts and palette. Underneath, the store follows the
Sky Warriors project's structure: Next.js 16 App Router, strict TypeScript,
Firebase Realtime Database, Razorpay checkout, ImageKit uploads and a full admin
panel.

The catalogue is the Aerovate AR range: AR No. 3, No. 7 and No. 9 feather
shuttlecocks, AR No. 3000 nylon shuttlecocks, and Tec Overgrip, Aero-Last,
Hyper Wrap and Aero-Wrap grips.

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Use Node 22. The storefront and admin need the Firebase variables; admin sign-in
needs `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET`. Every variable
is described in `.env.example`.

```bash
npm run lint
npx tsc --noEmit
npm run test:local && npm run test:admin && npm run test:firebase && npm run test:payments
npm run test:uploads && npm run test:deferred-images && npm run test:customer-auth && npm run test:receipts
npm run build
```

## First-time setup

1. Create a Firebase project for Arrow. Turn on Realtime Database and Google
   sign-in, and deploy the locked-down rules in `firebase/database.rules.json`.
   Store data lives under `/arrowCatalogue`.
2. Fill in `.env.local` (and the same variables in Vercel).
3. Sign in at `/admin/login` → **Products** → **Load starter catalogue**. This
   copies the products in `src/data/products.ts` into Firebase. Categories and
   homepage banners use the starter set until you edit them in admin.
4. **Confirm every price** in Admin → Products. The starter prices are placeholders.

## Before launch

- `src/data/brand.ts` holds the store name, support email, phone numbers,
  address, WhatsApp number, social links and delivery charges. The email is a
  placeholder (`hello@arrow.example`). Empty phone, address, WhatsApp and social
  values hide their UI.
- `src/data/published-policies.json` holds starter FAQ, shipping, refund, privacy
  and terms text. Have it reviewed, then edit it in Admin → Customer Care.
- Razorpay is limited to **test-mode keys** (`rzp_test_…`), as in the reference
  project. Going live means relaxing the checks in `src/lib/razorpay.ts` and
  `src/components/storefront/use-razorpay-payment.ts`, then following
  `docs/razorpay-test-mode.md` for webhooks.
- Feather tube counts aren't printed in the product photos, so the starter
  listings don't state them. Add them in admin.

## Where things live

| What | Where |
|---|---|
| Brand details, delivery charges | `src/data/brand.ts` |
| Starter catalogue, categories, homepage banners | `src/data/products.ts`, `categories.ts`, `hero-slides.ts`, `default-banner.ts`, `src/lib/home-banners.ts` |
| Product photos (originals) | `assets-source/products/` |
| Web catalogue images and banner artwork | `public/catalogue/`, `public/banners/` |
| Logo | `public/brand/arrow-logo.svg`, `arrow-badge.svg`, `arrow-badge.png` (receipts, Razorpay) |
| Allowed image sources | `src/lib/image-hosts.ts` |
| 3D home page (sections, three.js shuttle, shaders, fonts, Night Court CSS) | `src/frontend` |
| Store nav, footer, cart drawer (shared by all store pages) | `src/frontend/ui/Nav.jsx`, `src/frontend/sections/Footer.jsx`, `src/frontend/ui/CartDrawer.jsx` |
| Night Court colours for the store pages | `src/app/(store)/night-court.css` |
| Storefront routes | `src/app/(store)` (its own root layout) |
| Admin | `src/app/admin`, `src/components/admin` |

Images can be site-local paths under `/catalogue`, `/banners`, `/images` or
`/brand`, or uploads to this store's ImageKit account.

## Routes

Storefront: `/`, `/products`, `/products/[slug]`, `/categories/[slug]`, `/search`,
`/cart`, `/checkout`, `/about`, `/contact`, `/help/[faq|shipping|returns|privacy|terms]`.

Admin (`/admin/login` first): dashboard, products, categories, orders, customers,
coupons, banners, analytics, customer care and settings.

Feature guides are in `docs/`.

## Reference project

`skywarriors-main/` is the Sky Warriors project whose structure (pages, cart,
checkout, admin, Firebase, Razorpay) this store follows. Its look is not used.
It is git-ignored and excluded from lint and type-checking.

The store, the admin and the admin previews each have their own root layout
(`src/app/(store)`, `src/app/admin`, `src/app/(preview)`), so the storefront and
admin stylesheets never mix. Unknown URLs use `src/app/global-not-found.tsx`.
