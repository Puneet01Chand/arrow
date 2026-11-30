# Storefront redesign plan

Branch: `storefront-redesign`. Last updated 2026-11-29.

Every store page and the admin panel get rebuilt in Aerovate's own "Night Court" look.
Nothing should look like Sky Warriors. The 3D home page (`src/frontend`) stays as it is.

## Decisions

- **Database:** Firebase Realtime Database stays. Firebase Auth handles Google sign-in and
  ImageKit handles uploads. No Postgres. Only the UI changes; checkout, Razorpay and order
  logic stay as they are.
- **Look:** Night Court tokens in `src/frontend/styles/globals.css` (ink, paper, court green,
  volt; Archivo and Plex Mono). The product photos in `assets-source/products/` are the
  visual guide.
- **3D and shaders:** used only at key moments. These are the shader header on the shop,
  the 3D shuttle on the product page and a liquid-glass cart. Every other page uses glass,
  type, photos and motion, with no WebGL.
- **New feature:** a "My orders" account page. It is the only addition; everything else is
  a redesign of what already exists.
- **Hosting:** a VPS, eventually (not Vercel).

## Done: Phase 0 and Phase 1 (waiting for review)

- **Shared kit:** `src/app/(store)/court.css`, plus components in `src/components/court/`:
  - `variant-picker.tsx` (speed, colour and option pickers, and `Price`)
  - `plate-image.tsx`
  - `product-tile.tsx`
  - `skeletons.tsx`
  - `catalogue.ts`
  - `use-catalogue.ts`
  - `use-store-cart.ts`
- **Shop:** `/products`, `/categories/[slug]` and `/search` use `shop-page.tsx`.
- **Product page:** `/products/[slug]` uses `product-page.tsx`, `product-media.tsx` and
  `shuttle-studio.tsx`, with the canvas in `src/frontend/three/StudioCanvas.jsx`.
- `AddToCart.jsx` gained `block` and `openWidth` props. The defaults are unchanged, so the
  home page looks the same.
- `StoreScope.jsx` lists the rebuilt routes in `COURT`, which keeps them out of the old
  `.storefront-theme` styles.
- `night-court.css` no longer applies its old `main` rules to pages whose content is
  `.court`.

## Done: Phases 2 to 6 (waiting for review)

### Phase 2: cart and checkout

- [x] Cart drawer (`CartDrawer.jsx`): liquid-glass panel with photos, the stepper, a remove
      button and a free-delivery line with a meter. Cart lines now carry the display image
      and category (`cart.jsx`).
- [x] `/cart` (`components/court/cart-page.tsx`): lines on the left; summary, coupon and
      Checkout on the right. A removed line is hidden inside `startTransition` so React's
      `<ViewTransition>` plays its exit, then taken out of the cart (the cart is an external
      store, so its own updates never run as transitions).
- [x] `/checkout` (`checkout-view.tsx`, `checkout-addresses.tsx`, `checkout-details-form.tsx`,
      `google-sign-in.tsx`): three steps (sign in, address, review and pay) with a step
      indicator. `use-razorpay-payment.ts` and every API call are unchanged.
- [x] Confirmation (`checkout-confirmation.tsx`): order number, items, receipt download,
      next steps and more products.
- [x] The Sky Warriors toast is gone. The fly-to-cart shuttle and the stepper's live
      "n in cart" announcement are the feedback. `cart-feedback.tsx` is deleted.

### Phase 3: My orders

- [x] `/account` (`components/court/account-page.tsx`): sign-in prompt when signed out;
      orders with a status timeline, tracking and receipt; saved addresses with remove.
- [x] `GET /api/customer/orders` and `GET /api/customer/orders/receipt?order=` read through
      Firebase Admin and return only orders stamped with the verified Google uid, paid or
      confirming. Payment internals and notification logs are stripped
      (`lib/customer-orders.ts`). Tests: `tests/customer-orders.test.mjs` (in
      `test:customer-auth`).
- [x] Account link in the nav (icon and mobile sheet) and the footer's Help column.

### Phase 4: content pages

- [x] About, contact (with the form) and the help topics, in type and photos.
- [x] 404 (`global-not-found.tsx`) in the Night Court look.
- [x] Every store route is court-styled: `StoreScope.jsx` is deleted and the store layout no
      longer loads `storefront-theme.css`. The file stays only for the admin banner preview
      (see below).

### Phase 5: admin

- [x] Quieter Night Court through the theme layer (`admin-background.css`, `dashboard.css`,
      `order-details.css`, `order-payments.css`, `admin/fonts.css`): ink surfaces, court green
      for active and chart states, volt only for primary actions, Archivo and Plex Mono, pill
      buttons. Shell wordmark replaces the image logo. Sign-in page rebuilt. Every function and
      API call unchanged.
- [x] `/product-preview` renders the court `ProductPage` (new `preview` prop) and
      `ProductTile`, inside an `InertCartProvider` so trying the stepper never touches the
      real cart.

### Phase 6: cleanup and checks

- [x] Deleted the dead storefront components (catalogue, product card, detail, gallery,
      information, content skeleton, page motion, header, footer, home sections, cart view,
      toast) and `tests/page-motion.test.mjs`. `src/app/globals.css` pruned from 3,167 to
      1,579 lines (rules whose classes no component uses).
- [x] `tsc`, ESLint (0 errors; warnings only in `src/frontend`), every `npm run test:*`
      suite and `next build` pass.
- [x] Screenshots at 1440, 1024, 768 and 390 of the new pages with the starter catalogue.

## Still to do

- [ ] Test the full flow with Firebase connected: add to cart, change quantities, sign in,
      check out with Razorpay test keys, then see the order in My orders and in the admin.
      Needs `.env.local` with the Firebase, admin and Razorpay test variables.
- [x] Taste-skill review (`design-taste-frontend`) on the shop, product and about pages, a
      speed check and a full keyboard pass in a real browser (2026-11-30, starter catalogue).
      Fixed: product page scrolled sideways under 900px (`.media__thumbs` margins); tabbing to
      a speed chip left its top half under the nav (hidden radio now pinned to the chip's
      top); the 3D section's h2 was larger than the product h1; about-page kit photos loaded
      at 253px and showed at 691px at 768 (`sizes`). Keyboard: every stop shows a ring, order
      is logical, and the skip link lands in `main`. Speed (production build): no layout shift
      and no blocking time.
- [ ] Open from the review:
  - The shop header shader (`@shadergradient/react`, three.js) adds about 1 MB of parsed JS
    (250 KB gzipped) to `/products`. It loads after the page is interactive, but phones still
    download it. Option: skip it on small screens or Save-Data and show the CSS ground.
  - The shader keeps moving with no pause control (WCAG 2.2.2). It stops off screen and under
    reduced motion.
  - No `og:image` on store pages, so shared links have no picture.
  - Phone tap targets under 44px (breadcrumbs 29px, footer links 35px). They pass WCAG
    2.5.8's 24px minimum.
  - The product page's speed was not measured: without Firebase the production build shows
    the "missing product" page. Repeat it with the full flow test.
- [ ] Decide on home banners: the admin still manages them and `/banner-preview` still draws
      them with the old carousel and `storefront-theme.css`, but no store page shows them since
      the 3D home replaced the old home. Either retire the Banners module or give banners a
      place in the Night Court store; then delete `storefront-theme.css`.

## Working notes

- **Local preview without Firebase:** run
  `NEXT_PUBLIC_STARTER_CATALOGUE=1 npx next dev -p 3100`. The store pages then show the
  starter catalogue, cart lines are named from it and the help pages use the starter
  policies. This works only in development. Adding to the cart still needs the real Firebase
  variables in `.env.local`.
- **Class names:** check new ones against `src/app/globals.css`,
  `src/app/(store)/storefront-theme.css` and `src/frontend/styles/globals.css` before using
  them. For example, `.shop` and `.price` were already taken. Scope new rules under `.court`.
- **Old global rules:** `src/app/globals.css` still sets `h1`–`h3` sizes and an `a:hover`
  colour. Give every court heading its own size and weight; `.court` sets
  `--accent: currentColor` to cancel the link colour.
- **Lint:** the React Compiler lint rules are errors outside `src/frontend`. Don't read refs
  during render or call setState synchronously in an effect. Name mutable ref props
  `somethingRef`.
- **Motion:** one entrance on load (`data-enter`), hover and press on every control, and no
  fade-ins on scroll. Respect `prefers-reduced-motion`.
- **Next.js 16:** read `node_modules/next/dist/docs/` before using a new API. View
  transitions use React's `<ViewTransition>`.
- **Before launch:** this list is in `README.md` (placeholder prices, contact details,
  policy text, Razorpay live keys).
