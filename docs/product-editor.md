# Product editor

The existing Add Product and Edit Product dialog uses one flat form: name, description, category, image upload, prices, available quantity, optional colours, product status, and storefront placement. There is no fabricated initial image, stock count, or sample marker for new products. Required values are validated inline, with a summary that preserves the form on failure. The main image can be replaced or removed; uploads continue to use the existing protected ImageKit endpoint. Product editing is upload-only: there is no manual image URL or library selector, and no per-colour image upload. Previously saved main/option images remain supported and are preserved on edit. Banner image controls share the same upload recovery behaviour while retaining their URL and image-library options.

## Persisted fields

Products retain the existing `slug`, `name`, `description`, `category`, `image`, `price`, optional `compareAtPrice`, `status`, `featured`, `popular`, `addedAt`, and `variants`. New optional fields are:

- `Product.hasVariants?: boolean`: whether the product exposes colour or other option selection.
- `ProductVariant.color?: string`: a six-digit `#RRGGBB` colour.
- `ProductVariant.image?: string`: the option's optional image URL, including ImageKit URLs.

Each variant retains its existing `id`, `label`, and non-negative integer `stock`. Total available inventory is always the sum of variant quantities. A product without visible options still has one internal stock record, so existing bag and order references continue to work. No separate conflicting total is stored. Existing records without these optional fields remain valid, and existing option IDs, source URLs, dates, and other metadata are preserved on edit.

The product service generates a URL slug from the name at save time. There is no slug field. Colliding names receive a safe numeric suffix, truncated to fit the existing URL limit. Existing slugs stay immutable when names change to preserve routes and bag references. The persistence boundary also rejects conflicting creation rather than silently updating a record. Selling prices may be zero or positive and have at most two decimal places; an MRP must be strictly greater. Discount percentage and In Stock / Out of Stock are derived values, not independent fields.

## Storage and save confirmation

Product writes now go through the signed-in admin API to Firebase Realtime Database. The form awaits database confirmation before reporting success, and failed writes leave the form open. Product reads are shared across devices; browser storage remains only a migration backup. The old `persistProduct` helper remains for legacy storage compatibility tests but is no longer the admin save destination. See `firebase-realtime-database.md` for migration and deployment. ImageKit continues to store files independently, while product records store their URLs.

Featured and bestseller lists filter the persisted `featured` and `popular` fields and show the first four matching active products in catalogue order. New records are prepended, so a new featured/bestseller selection appears immediately. The existing four-card layout is unchanged.

The Available Colors section places name, hex code/picker, and quantity together in each colour row, with Add/Remove Color actions. The total above is read-only and updates automatically. Existing non-colour pack/size options retain their quantity inputs above the colour section. Removing all colours returns to one stock quantity.

Selecting a system file immediately shows its preview. A failed or cancelled upload retains the selected file for Retry upload or Discard selection. Save is blocked until the file uploads successfully or the selection is discarded; a blob preview is never persisted as a product image. Discarding restores the previous saved image. Object URLs are released when replaced, discarded, uploaded, or unmounted.

If an upload succeeds but saving fails, the successful URL stays in the form. Retrying Save reuses it without uploading again. Automatic deletion is not attempted because existing ImageKit assets may be shared by other records.

The storefront shows colour/option selection, updates the image for the selected variant, and derives availability from that variant's quantity. An unavailable colour may be inspected but cannot be added to the bag. Legacy pack/size labels remain selectable without requiring a colour.

There is no product-wide image gallery in the current model. The form therefore supports a required main image plus optional per-variant images; it does not introduce a disconnected gallery UI.

## Verification

- `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- `npm run test:local`: existing commerce tests plus product editor/persistence cases covering legacy records, field validation, creation, editing, duplicate slugs, colour/image round-trips, stock calculations, and failed writes.
- `npm run test:uploads` and `npm run test:admin`: existing upload validation and session checks.
- Use an isolated local preview origin for creation/editing UI checks so test products do not alter the user's normal storefront catalogue.
- Actual remote ImageKit uploads require configured keys. Pasted URLs, library choices, upload validation/error handling, and the existing ImageKit integration remain available; missing keys must not be reported as a successful cloud upload.
