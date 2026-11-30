"use client";
import { useEffect, useRef, useState } from 'react';
import type { HomeBanner } from '@/types/home-banner';
export function AdminBannerPreview({banner,mobile=false}:{banner:HomeBanner;mobile?:boolean}) {
  const host=useRef<HTMLDivElement>(null),frame=useRef<HTMLIFrameElement>(null);
  const [width,setWidth]=useState(800),[height,setHeight]=useState(720);
  const viewport=mobile?390:1440;
  const scale=Math.min(1,width/viewport);
  useEffect(()=>{
    if(!host.current)return;
    const observer=new ResizeObserver(entries=>setWidth(entries[0].contentRect.width));observer.observe(host.current);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const send=()=>frame.current?.contentWindow?.postMessage({type:'aerovate-banner-draft',banner},window.location.origin);
    const receive=(event:MessageEvent)=>{
      if(event.origin!==window.location.origin||event.source!==frame.current?.contentWindow)return;
      if(event.data?.type==='aerovate-banner-preview-ready')send();
      if(event.data?.type==='aerovate-banner-preview-size'&&Number.isFinite(event.data.height))setHeight(Math.min(2400,Math.max(100,event.data.height)));
    };
    window.addEventListener('message',receive);send();return()=>window.removeEventListener('message',receive);
  },[banner]);
  return <div ref={host} className="managed-banner-preview"><div className="managed-banner-preview-size" style={{width:viewport*scale,height:height*scale}}><iframe ref={frame} src="/banner-preview" title={`Website preview: ${banner.name||'New banner'}`} loading="lazy" tabIndex={-1} onLoad={()=>frame.current?.contentWindow?.postMessage({type:'aerovate-banner-draft',banner},window.location.origin)} style={{width:viewport,height,transform:`scale(${scale})`}}/></div></div>;
}
