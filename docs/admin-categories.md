# Admin categories and overview

Categories use the existing Firebase Realtime Database workspace, under `aerovateCatalogue/categories`. Each record has a stable internal `id` and editable `name`, `description`, and `image`. Existing workspaces without this field keep Tennis, Pickleball, Grips & accessories, and Bags. Older product category identifiers are retained safely. Writes share the existing workspace ETag transaction so category changes cannot overwrite carts, policies, stock, coupons, or orders.

Admin → Categories shows image cards with names, short descriptions, and product counts, including archived products. The internal URL identifier is no longer displayed. Add Category generates the identifier from its name. Edit changes the display name; identifiers are deliberately immutable to preserve product references and routes. Category detail lists the actual assigned products, price, total variant stock, and status. Empty categories link to Add Product with that category selected. Category and product deletion require confirmation. Category deletion is rejected while any active or archived products remain assigned, or while the saved promotional banner uses the category. Product deletion preserves saved order snapshots and ImageKit files; existing cart lines become unavailable. `categoriesInitialized` preserves an intentionally empty category list when Realtime Database stores an empty array as null.

Product forms and filters use the saved list. The server rejects product saves to categories that have not been saved. Duplicate names and identifiers, empty names, and invalid names are rejected. Up to 100 categories are supported. The protected category API uses the existing signed admin session, same-origin JSON checks, bounded requests, and private/no-store responses.

The storefront layout and styling are unchanged. Shared data lookups resolve saved category names and new category routes, preserving existing category URLs. Homepage collection cards use saved category image/name/description data without changing their layout. Deleted category links are hidden from navigation; legacy built-in category URLs redirect to Products when removed. Promotional artwork is retained. Deploy all updated application files together before creating products in new categories; older deployed versions only understand the original four categories.

Analytics used the same component as Dashboard with no unique functionality; `/admin/analytics` redirects to `/admin`. Inventory was a placeholder; `/admin/inventory` redirects to Products. The nonfunctional Customers placeholder was removed from the sidebar; Orders, Banners, Coupons, Customer Care, and Settings remain. Product and colour stock management is unchanged.

Dashboard uses saved product and stock counts and unpaid selection records. Legacy `DEMO-*`/sample-customer orders are excluded from its overview without deleting them. Fictional visitors, conversion figures, and revenue charts have been removed. Revenue is not inferred from unpaid selections.

Verification: category tests run with `npm run test:firebase`; existing product, cart, upload, and session tests remain. Live local admin/API checks used a temporary archived product and category to verify add, rename, refresh, category membership, duplicate rejection, reassignment, and preserved colour stock, then removed only the temporary records and verified original product/coupon/order data against a baseline.

## Files changed for this feature

- `src/app/admin/(protected)/[module]/page.tsx`: category page and legacy redirects.
- `src/components/admin/admin-shell.tsx`, `dashboard.tsx`: navigation and saved-data overview.
- `src/components/admin/categories-manager.tsx`: image cards, detail, image/name/description editor, inline product editing, and confirmed archive/delete dialogs.
- `src/components/admin/products-manager.tsx`, `product-form.tsx`: saved category options and links into product editing/creation.
- `src/components/admin/admin-background.css`, `product-form.css`: admin-only brand/status/error colours. `category-manager.css` provides responsive category cards; `admin-toast.tsx` and scoped toast CSS make snackbars lime green.
- `src/app/api/admin/categories/route.ts`, `src/lib/managed-categories.ts`: authorised category persistence and validation.
- `src/lib/firebase-products.ts`, `cloud-commerce.ts`, `local-validation.ts`, `product-editor.ts`: category associations and persistence compatibility.
- `src/components/local/local-store.tsx`, `src/types/product.ts`, `src/types/local-store.ts`, `src/data/categories.ts`: category records and shared data plumbing.
- `src/app/(store)/categories/[slug]/page.tsx`, `src/components/storefront/catalogue.tsx`, `product-card.tsx`, `product-detail.tsx`: internal category route/name lookups only; no storefront layout, CSS, or purchase flow changes.
- `tests/managed-categories.test.mjs`, `tests/local-commerce.test.mjs`, `package.json`: category coverage and updated structural category validation expectation.

The pre-existing session configuration diagnostic change in `shopper-session.ts` and its test were retained, not rewritten as part of this feature.

## Image-card follow-up verification

The existing Bags photograph was uploaded through the category editor to ImageKit and saved, keeping its name, description, and visual content. Temporary QA category/product records verified metadata persistence, inline product editing, archive support, confirmed deletion, and protection of categories with assigned products. Those temporary records were removed and the original products, stock, coupons, and orders compared against a baseline. Unit tests cover safe category image references, descriptions, deletion confirmations, prevention of orphaned products, non-resurrection of deleted categories, and empty Firebase array handling.

Category uploads reuse the existing protected upload endpoint with `kind=category`, under `/aerovate/categories`; all existing MIME, size, dimension, and admin checks remain. Category card images, names and descriptions also feed the homepage collection cards and mobile category links/search labels.
