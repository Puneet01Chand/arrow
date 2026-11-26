'use client';
import { useState } from 'react';
import { AssetImage } from '@/components/shared/asset-image';
import { productDisplayImage } from '@/lib/product-editor';
import './product-gallery.css';
export function ProductGallery({image,images=[],name,category=''}:{image:string;images?:string[];name:string;category?:string}) {
  const [selected,setSelected]=useState('');
  const all=Array.from(new Set([...images,image].filter(Boolean)));
  const active=all.includes(selected)?selected:image||all[0];
  return <div className="product-gallery"><div className="detail-image">{active?<AssetImage key={active} src={productDisplayImage(active,category)} alt={name} sizes="(max-width: 700px) 100vw, 50vw" eager/>:<p className="product-gallery-empty">Select a product image to preview it here.</p>}</div>
    {all.length>1&&<div className="product-gallery-thumbnails" role="group" aria-label="Product images">{all.map((src,index)=><button type="button" key={src} aria-label={`View image ${index+1} of ${name}`} aria-pressed={active===src} onClick={()=>setSelected(src)}><AssetImage src={productDisplayImage(src,category)} alt={`${name} — image ${index+1}`} sizes="72px"/></button>)}</div>}
  </div>;
}
