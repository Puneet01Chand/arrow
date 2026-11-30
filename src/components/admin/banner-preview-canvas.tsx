"use client";
import { useEffect, useRef, useState } from 'react';
import { HomeBannerView } from '@/components/storefront/home-banner-view';
import type { HomeBanner } from '@/types/home-banner';
export function BannerPreviewCanvas() {
  const [banner,setBanner]=useState<HomeBanner|null>(null);
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    function receive(event:MessageEvent){
      if(event.origin!==window.location.origin||event.source!==window.parent||event.data?.type!=='aerovate-banner-draft')return;
      const b=event.data.banner;
      if(!b||!['hero','split','overgrip'].includes(b.style)||!['id','name','eyebrow','heading','description','cta','destination','image','imageAlt'].every(key=>typeof b[key]==='string'&&b[key].length<=2000)||!/^\/(?!\/)/.test(b.destination))return;
      if(b.image!==''&&!/^https:\/\//.test(b.image)&&!b.image.startsWith(`blob:${window.location.origin}/`))return;
      if(b.mobileImage!==undefined&&(typeof b.mobileImage!=='string'||b.mobileImage.length>2000||(b.mobileImage!==''&&!/^https:\/\//.test(b.mobileImage)&&!b.mobileImage.startsWith(`blob:${window.location.origin}/`))))return;
      setBanner(b);
    }
    window.addEventListener('message',receive);window.parent.postMessage({type:'aerovate-banner-preview-ready'},window.location.origin);
    return()=>window.removeEventListener('message',receive);
  },[]);
  useEffect(()=>{
    if(!root.current)return;
    const report=()=>window.parent.postMessage({type:'aerovate-banner-preview-size',height:Math.ceil(root.current?.getBoundingClientRect().height??100)},window.location.origin);
    const observer=new ResizeObserver(report);observer.observe(root.current);report();return()=>observer.disconnect();
  },[banner]);
  return <div ref={root} className="storefront-theme home-page" style={{display:'flow-root',minHeight:0}} onClick={event=>event.preventDefault()}>{banner?.image?<HomeBannerView banner={banner}/>:<p style={{padding:24}}>Upload an image to preview this banner.</p>}</div>;
}
