# Product content, tags and gallery

In **Admin → Products → Add product / Edit**, the existing product form now supports:

- **Product Description:** the description shown beside the image and in “The details”. Existing original product facts populate the editor without replacing the saved record merely by opening it.
- **Product information:** optional bullet points, one per line (up to 20, 300 characters each).
- **Specifications:** optional name/value rows; add or remove any row (up to 30; names 100 characters, values 500). Names must be unique. Empty rows must be completed or removed before Save. Clearing every row hides the specifications panel.
- **Product tag:** optional text up to 40 characters. Suggestions include New Arrival, Premium Ball, Made in Japan and Limited Period Offer; custom labels work too. The label replaces the percentage discount badge, while prices remain unchanged. Sold-out availability still takes priority. A tag is a label; it has no automatic expiry date.
- **Additional images:** up to seven beyond the main product image. Select, replace, remove, or reorder them. The main image remains on product cards; the detail page shows clickable, keyboard-accessible thumbnails when multiple images are present. Single-image products retain the existing image layout.
- **Live storefront preview:** expand this section to switch between Product page and Product card, or desktop/mobile. It uses the actual storefront components in an authenticated, isolated iframe. Local selections appear before upload. The preview cannot purchase or navigate away.

## Saving and compatibility

All files remain local until Save Product. The existing protected ImageKit endpoint validates each upload. The main image and additional images upload sequentially, then Firebase saves their URLs with the product. Successful uploads are cached by selection: a later image failure or database failure does not re-upload those files on retry. Replacing/removing a selection revokes its object URL; cancellation/unmount cleans up the remaining previews. Existing ImageKit files are never automatically deleted.

Firebase stores `images`, `tag`, and a versioned `information` object alongside the existing product fields. Images and product data remain separate. The information version marker preserves an intentionally empty section because Realtime Database omits empty arrays. Legacy products continue using their original published information until edited; opening/cancelling the form does not write a migration. No bulk catalogue update was performed.

The storefront card, product description, specifications, prices and purchase controls retain their existing design. The only new image presentation is the thumbnail gallery. Empty optional information panels are omitted.

## Verification

Executed TypeScript, ESLint, production build, and 85 automated tests (24 local/product, 44 Firebase/catalogue, 8 deferred-image, 7 upload-validation, 2 admin-session). New tests cover content validation, legacy facts, removal, Firebase's omitted empty arrays, image order/removal, and retaining successful uploads after a later image fails.

Browser checks verified the original Tour+ description/specifications populate, a local additional-image thumbnail switches the main image, New Arrival replaces the card discount badge, and clearing information/specifications hides both optional sections. Mobile gallery width was checked at 390 px without horizontal overflow, and keyboard selection switches thumbnails. A temporary archived product verified real Firebase round trips for multiple existing ImageKit URLs, tag/content values, and clearing all optional fields. That temporary record was deleted and the original catalogue, stock, banners, coupons and orders were compared unchanged. New gallery upload failure sequencing was tested with an isolated transport, without inducing a live provider outage.

Files: `src/types/product.ts`, `src/lib/{product-editor,local-validation,cloud-catalogue,deferred-image}.ts`, `src/data/product-information.ts`, the product editor/preview/gallery components and their scoped CSS, `/product-preview`, its authentication matcher, the preview-only store-provider guard, and the relevant tests. `src/data/products.ts` only changes its type-import path for the shared validation/test compilation.
