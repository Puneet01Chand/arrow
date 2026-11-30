'use client';
import { useEffect, useRef, useState } from 'react';
import type { Product, ManagedCategory } from '@/types/product';
import { validProduct, validImageReference } from '@/lib/local-validation';
import { ProductPage } from '@/components/court/product-page';
import { ProductTile } from '@/components/court/product-tile';
import { InertCartProvider } from '@/frontend/lib/cart.jsx';

// The admin's unsaved product, drawn by the live store components: the
// product page or its listing tile. Links and the cart are inert here.
export function ProductPreviewCanvas() {
  const [draft, setDraft] = useState<{ product: Product; categories: ManagedCategory[]; card: boolean } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'aerovate-product-draft') return;
      const { product, categories, card } = event.data;
      if (!product || !Array.isArray(categories) || categories.length > 100 || !categories.every((c) => typeof c.id === 'string' && typeof c.name === 'string')) return;
      const imageAllowed = (image: unknown) => typeof image === 'string' && (image === '' || image.startsWith(`blob:${location.origin}/`) || validImageReference(image));
      if (!imageAllowed(product.image) || !Array.isArray(product.images) || !product.images.every(imageAllowed)) return;
      if (!Array.isArray(product.variants) || !product.variants.every((variant: unknown) => variant && typeof variant === 'object' && (!('image' in variant) || variant.image === undefined || imageAllowed(variant.image)))) return;
      // Validate all non-image fields with strict persisted-product validation. Blob URLs remain preview-only.
      const reference = '/catalogue/preview-validation.webp';
      if (!validProduct({ ...product, image: reference, images: product.images.map((_: string, index: number) => `${reference}-${index}`), variants: product.variants.map((variant: Product['variants'][number], index: number) => ({ ...variant, image: variant.image ? `${reference}-color-${index}` : undefined })) })) return;
      setDraft({ product, categories, card: card === true });
    };
    window.addEventListener('message', receive);
    parent.postMessage({ type: 'aerovate-product-preview-ready' }, location.origin);
    return () => window.removeEventListener('message', receive);
  }, []);
  useEffect(() => {
    if (!root.current) return;
    const report = () => parent.postMessage({ type: 'aerovate-product-preview-size', height: Math.ceil(root.current?.getBoundingClientRect().height ?? 200) }, location.origin);
    const observer = new ResizeObserver(report);
    observer.observe(root.current);
    report();
    return () => observer.disconnect();
  }, [draft]);
  return (
    <InertCartProvider>
      <div ref={root} className="preview-root" onClickCapture={(event) => { if ((event.target as Element).closest('a')) event.preventDefault(); }}>
        {draft ? (
          draft.card ? (
            draft.product.image ? (
              <div className="court preview-card">
                <ProductTile product={draft.product} categories={draft.categories} />
              </div>
            ) : (
              <p className="preview-note">Choose a product image to preview the tile.</p>
            )
          ) : (
            <ProductPage slug={draft.product.slug} preview={{ product: draft.product, categories: draft.categories }} />
          )
        ) : (
          <p className="preview-note">Opening the product preview…</p>
        )}
      </div>
    </InertCartProvider>
  );
}
