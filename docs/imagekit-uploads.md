# ImageKit uploads

The existing product and banner image pickers upload through `POST /api/admin/uploads`. The Node.js handler checks the existing signed admin session and same-origin request, bounds the multipart body, verifies file size and MIME type, and fully decodes the image using Sharp before uploading with the official `@imagekit/nodejs` SDK. The private key is used only on the server. No upload signature or private credential is sent to the browser.

## Setup

Copy the ImageKit entries from `.env.example` into your ignored `.env.local` and replace the public/private key placeholders with the actual keys from ImageKit's Developer dashboard:

```dotenv
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your_imagekit_id
```

Keep the existing `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` settings. Never use a `NEXT_PUBLIC_` prefix for these settings. All three ImageKit settings are checked server-side; the SDK itself authenticates uploads using the private key. Restart `npm run dev` after editing environment variables. For Vercel, configure these same variables in the intended deployment environment and redeploy.

## Local test

1. Sign in at `/admin/login` with your configured admin credentials.
2. In Products, create or edit a product. Choose a static JPG, PNG, or WebP no larger than 4 MB and 25 megapixels.
3. Selecting a file shows a local browser preview, filename, size, and “Image selected — not uploaded yet”. No upload request is made. Replace, remove, or cancel freely before saving.
4. Complete the required fields and click Save Product. The form validates before uploading, shows the actual image-transfer progress, then saves the returned ImageKit URL in Firebase. Success appears only after both operations succeed. Reload and check the product image. Repeat with Banners and Categories.
5. Test an unsupported file, an oversized image, cancelling a local selection, and an expired admin session. Each should leave the previous saved image unchanged. A missing server configuration returns a clear setup error.
6. A request without a valid session returns `401`. An authenticated cross-origin request returns `403`. The endpoint never returns credentials or raw SDK errors.

The progress bar measures transfer to the Next.js server; once transfer finishes the picker reports that ImageKit is saving the image, and waits for the server's final response. It does not claim to measure the server-to-ImageKit transfer.

## Storage boundary

ImageKit stores image files under `/aerovate/products` , `/aerovate/banners`, and `/aerovate/categories`. The endpoint returns only the delivery URL. Product saves now persist that URL in Firebase Realtime Database through the protected admin API. Banner data now also uses Firebase Realtime Database. Neither stores uploaded file bytes. Image storage remains separate from product persistence; Firestore is not used.

Existing pasted HTTPS URLs, library images, and older embedded images continue to work. Only this account's ImageKit path is added to Next.js `remotePatterns`; custom HTTPS images retain the existing unoptimized rendering behaviour. The shared `AssetImage` component displays the new URLs in admin previews, product cards/details, cart, search, and the editable promotional banner. Hero previews and the homepage use the same carousel component; its images use centered cover sizing. Product and editorial image sizing is unchanged.

Uploading and saving a record are separate operations. A failed upload keeps the selected file and all form fields. If upload succeeds but record saving fails, the form retains the confirmed URL and subsequent Save attempts retry the database write without re-uploading. Discarding the form after such a partial failure can leave an unreferenced asset in ImageKit; manage unused files in ImageKit's Media Library. No automatic deletion is attempted because images may be referenced elsewhere. A lost upload response cannot be deduplicated without a confirmed URL. Replacing a product image does not delete its previous file, which might still be used elsewhere.

The 4 MB file limit leaves room for multipart overhead under Vercel's 4.5 MB request limit. The endpoint also limits reads when Content-Length is missing. The upload limiter permits 30 attempts per session per 10 minutes, per running server instance; use a shared limiter if deploying across many instances. Uploads have a provider timeout and do not automatically retry, avoiding accidental duplicates.

## Checks

```sh
npx tsc --noEmit
npm run lint
npm run test:deferred-images
npm run test:uploads
npm run test:admin
npm run test:local
npm run build
```

A real ImageKit upload requires valid account keys and network access. Automated validation tests do not create remote assets.

## Deferred save implementation

`DeferredImage` owns the selected file, local object URL, and confirmed upload URL. The shared `useDeferredImage` hook and controlled `ImagePicker` are used by all three existing image-upload forms. Object URLs are revoked on replacement, removal, successful save, cancellation, and unmount. Existing URL/library selections (where enabled) do not upload. No credentials or authentication endpoints changed.

Each form locks its fields and submit action during upload/save, reports the actual current stage with an accessible status and reduced-motion-aware spinner, and retains errors for retry. Upload progress measures browser-to-server transfer only; ImageKit processing remains indeterminate. Unsaved image/text edits warn on cancel, modal dismissal, link navigation, sign-out, and browser unload. In-progress saves prevent modal dismissal and navigation links.

Verification on 20 October 2026 included real ImageKit upload and Firebase save for a temporary archived product and hidden banner; both database records were removed afterwards and original catalogue fields/stock were compared with a fresh baseline. The two test image assets remain in ImageKit, following the no-automatic-deletion policy. Local previews/removal were checked for categories without creating a public category. Unit tests simulate database-save retry and upload failures; no live Firebase outage was induced.

## Files changed for this update

- Hero sizing: `src/app/globals.css` (carousel image rule only).
- Shared upload workflow: `src/lib/deferred-image.ts`, `src/components/admin/use-deferred-image.tsx`, `image-picker.tsx`, and `save-feedback.css`.
- Save integration: admin `product-form.tsx`, `banner-editor.tsx`, and `categories-manager.tsx`.
- Local banner canvas: `src/components/admin/banner-preview-canvas.tsx` (same-origin blob previews only; persisted URLs remain HTTPS).
- Validation: `src/lib/product-editor.ts` and `src/lib/home-banners.ts` (validate non-image fields before upload, never persist local preview URLs).
- Modal protection: `src/components/admin/admin-dialog.tsx`.
- Loading feedback: admin `products-manager.tsx`, `coupons-manager.tsx`, `orders-manager.tsx`, and `customer-care-manager.tsx`.
- Checks and documentation: `package.json`, `tests/deferred-image.test.mjs`, `tests/product-editor.test.mjs`, `tests/home-banners.test.mjs`, and this document. Earlier uncommitted banner-manager/favicon changes were preserved.

Checks executed: TypeScript, ESLint, production build, and 75 automated tests (20 local/product, 40 Firebase/catalogue, 7 upload validation, 2 admin session, 6 deferred upload). Desktop 1440 px, tablet 820 px, and mobile 390 px verified in the browser; all five currently published hero images loaded with cover sizing and matched their parent dimensions. Product thumbnails retained contain sizing. No live database failure was induced; database-retry behavior is covered by the isolated deferred-upload tests.
