# Homepage banner management

Admin → Banners manages the four original carousel slides and the two existing promotional banners. Existing saved promotional image/text/link values are used when initializing the collection; no migration reset or hardcoded replacement occurs. The original overgrip feature copy and hero artwork remain.

Three existing website styles are supported:

- Hero: background artwork, overlaid eyebrow/headline/description/button, in the top carousel.
- Collection: image and coloured text panel, matching the feather shuttlecock collection banner.
- Editorial feature: full image plus editorial copy, matching the Tour Pro overgrip section.

Sub banners can be placed below bestsellers or below featured products. Each placement is ordered independently. New banners start hidden. The editor supports text with heading line breaks, image upload through the existing protected ImageKit endpoint, alt text, internal destination, visibility, style, placement, and order.

## Data and safety

The existing Firebase Realtime Database workspace stores `bannerManager: {version: 1, items: [...]}`. Its versioned envelope preserves an intentionally empty list even when Realtime Database stores an empty array as null. Until initialized, the server derives the six existing banners from the original hero data, saved legacy banner, and overgrip feature. Other workspace transactions preserve the manager. Legacy `banner` data remains intact for compatibility, but the homepage uses the new manager once initialized.

`/api/admin/banners` requires the existing signed admin cookie. Writes require same-origin JSON, bounded bodies, valid images/text/placements/internal destinations, and a matching per-banner revision. A stale save, status action, or delete returns 409. At most 40 banners are supported. Private/no-store responses are used. Public store responses contain only active banners. Banner links must target saved categories or active products; a hidden banner with a removed destination must be edited before restoring it.

Hide and Archive preserve content and images. Restore makes a banner visible. Permanent deletion requires confirmation and removes only that record, retaining the uploaded ImageKit asset. It never deletes products or orders. Category deletion checks the visible banner collection so it cannot leave an active banner linked to a deleted category.

The homepage reads initial active banners at request time to avoid flashing hidden default campaigns, then uses the existing client store refresh flow. If the initial read fails, it does not show default campaigns; the client store reports connection errors and can recover. Deploy the related application files together before making production banner changes.

## Exact previews

`HomeBannerView` and `CampaignCarousel` render both the website and editor previews. The protected `/banner-preview` document loads the storefront theme without the admin shell, preventing admin CSS from changing preview layout. Each preview is rendered at a real 1440 px desktop or 390 px mobile viewport and scaled to fit its panel. The editor updates it through same-origin messages bound to the expected iframe/parent windows; links are non-interactive. The preview document skips unrelated store fetching and reports content height with ResizeObserver. List previews are loaded lazily. No draft content or credentials are placed in a URL. Preview pages require admin authentication and are marked noindex.

## Verification

`npm run test:firebase` includes banner preservation/migration, all three styles, edits, ordering, hide/archive/restore/delete, empty collections, stale revisions, invalid content, public visibility, destination checks, and unrelated commerce data preservation.

Live local checks used three temporary hidden banners to test adding, editing, refresh persistence, publishing/hiding, archive/restore, delete confirmation and deletion, API authorization, and cross-origin rejection. Desktop/mobile previews were inspected in the browser. Restoring a test sub banner rendered its saved heading on the actual homepage. Temporary records were deleted afterward and original banners/products/stock/categories/orders/coupons compared against a baseline.

Primary files: `types/home-banner.ts`, `lib/home-banners.ts`, `app/api/admin/banners/route.ts`, `components/admin/banner-editor.tsx`, `banner-preview.tsx`, `banner-preview-canvas.tsx`, `banner-manager.css`, `app/banner-preview/page.tsx`, `components/storefront/home-banner-view.tsx`, and `app/(store)/page.tsx`. Shared workspace/provider/type integration preserves the existing database and authentication.
