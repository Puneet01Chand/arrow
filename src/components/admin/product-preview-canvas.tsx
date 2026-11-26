'use client';
import { useEffect,useRef,useState } from 'react';
import type { Product,ManagedCategory } from '@/types/product';
import { validProduct,validImageReference } from '@/lib/local-validation';
import { ProductDetail } from '@/components/storefront/product-detail';
import { ProductCard } from '@/components/storefront/product-card';
import { CartFeedbackProvider } from '@/components/storefront/cart-feedback';
export function ProductPreviewCanvas(){
  const [draft,setDraft]=useState<{product:Product;categories:ManagedCategory[];card:boolean}|null>(null);
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const receive=(event:MessageEvent)=>{
      if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='arrow-product-draft')return;
      const {product,categories,card}=event.data;
      if(!product||!Array.isArray(categories)||categories.length>100||!categories.every(c=>typeof c.id==='string'&&typeof c.name==='string'))return;
      const imageAllowed=(image:unknown)=>typeof image==='string'&&(image===''||image.startsWith(`blob:${location.origin}/`)||validImageReference(image));
      if(!imageAllowed(product.image)||!Array.isArray(product.images)||!product.images.every(imageAllowed))return;
      if(!Array.isArray(product.variants)||!product.variants.every((variant:unknown)=>variant&&typeof variant==='object'&&(!('image' in variant)||variant.image===undefined||imageAllowed(variant.image))))return;
      // Validate all non-image fields with strict persisted-product validation. Blob URLs remain preview-only.
      const reference='/catalogue/preview-validation.webp';
      if(!validProduct({...product,image:reference,images:product.images.map((_:string,index:number)=>`${reference}-${index}`),variants:product.variants.map((variant:Product['variants'][number],index:number)=>({...variant,image:variant.image?`${reference}-color-${index}`:undefined}))}))return;
      setDraft({product,categories,card:card===true});
    };
    window.addEventListener('message',receive);parent.postMessage({type:'arrow-product-preview-ready'},location.origin);return()=>window.removeEventListener('message',receive);
  },[]);
  useEffect(()=>{if(!root.current)return;const report=()=>parent.postMessage({type:'arrow-product-preview-size',height:Math.ceil(root.current?.getBoundingClientRect().height??200)},location.origin);const observer=new ResizeObserver(report);observer.observe(root.current);report();return()=>observer.disconnect();},[draft]);
  return <CartFeedbackProvider><div ref={root} className="storefront-theme" style={{display:'flow-root',padding:24}} onClickCapture={event=>{if((event.target as Element).closest('a'))event.preventDefault();}}>
    {draft?(draft.card?(draft.product.image?<div style={{maxWidth:340,margin:'auto'}}><ProductCard product={draft.product} presentation="editorial" categoryName={draft.categories.find(category=>category.id===draft.product.category)?.name}/></div>:<p>Select a product image to preview the card.</p>):<div className="container"><ProductDetail slug={draft.product.slug} previewProduct={draft.product} previewCategories={draft.categories}/></div>):<p>Opening product preview…</p>}
  </div></CartFeedbackProvider>;
}
