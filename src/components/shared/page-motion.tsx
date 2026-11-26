'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const cards='.product-card,.category-card,.metric-card,.admin-category-card,.brand-game,.cart-line';
const blocks='.page-intro,.editorial-heading,.dashboard-heading,.section-heading,.admin-panel,.admin-filter-bar,.product-detail > div,.product-information-heading,.product-story,.product-information-panels,.care-heading,.care-section,.care-question,.care-contact-note,.contact-details,.contact-court-photo,.contact-form,.checkout-stage,.checkout-order-summary,.checkout-auth,.sky-original-login-card,.sky-original-login-story,main > section:not(.campaign-carousel):not(.product-information):not(.related-products)';
const targets=`${cards},${blocks}`;
const excluded='.content-skeleton,.home-loading,.admin-loading,.loading-shimmer,[role="dialog"],dialog,[aria-modal="true"],.modal-overlay,.admin-dialog-overlay,.campaign-carousel,.is-removing';

export function PageMotion({children}:{children:React.ReactNode}) {
  const pathname=usePathname();
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const element=root.current;
    if(!element||!('IntersectionObserver' in window)||!('animate' in Element.prototype))return;
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    let stop=()=>{};
    function start(){
      stop();
      if(preference.matches||!element)return;
      const seen=new WeakSet<Element>();
      const waiting=new Set<Element>();
      const active=new Set<Animation>();
      const added=new Set<Element>();
      let frame=0;
      let lastScroll=window.scrollY;
      let scrollingDown=false;
      const onScroll=()=>{
        const current=window.scrollY;
        if(current!==lastScroll)scrollingDown=current>lastScroll;
        lastScroll=current;
      };
      window.addEventListener('scroll',onScroll,{passive:true});
      const observer=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(!entry.isIntersecting||!scrollingDown)continue;
          const target=entry.target as HTMLElement;
          observer.unobserve(target);waiting.delete(target);
          // Never move a field or panel the customer has already started using.
          if(target.contains(document.activeElement))continue;
          const siblings=Array.from(target.parentElement?.children??[]).filter(child=>child.matches(target.matches(cards)?cards:blocks));
          const delay=target.matches(cards)?Math.max(0,siblings.indexOf(target)%4)*55:0;
          const animation=target.animate([
            {opacity:.35,translate:'0 24px'},
            {opacity:1,translate:'0 0'},
          ],{duration:460,delay,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
          active.add(animation);
          void animation.finished.then(()=>active.delete(animation),()=>active.delete(animation));
        }
      },{threshold:0,rootMargin:'0px 0px -20px 0px'});
      function register(target:Element){
        if(seen.has(target)||target.closest(excluded))return;
        if(!target.matches(cards)){
          if(target.querySelector(cards))return;
          const parent=target.parentElement?.closest(blocks);
          if(parent&&element!.contains(parent)&&!parent.querySelector(cards))return;
        }
        seen.add(target);
        // Content already on screen, including freshly fetched cards, appears normally.
        // Only content below the viewport gets a scroll-triggered entrance.
        const bounds=target.getBoundingClientRect();
        if(bounds.top<window.innerHeight&&bounds.bottom>0)return;
        waiting.add(target);observer.observe(target);
      }
      function scan(node:Element){
        if(node.matches(targets))register(node);
        node.querySelectorAll(targets).forEach(register);
      }
      scan(element);
      // Async product grids, admin tables, and streamed page sections arrive later.
      const mutations=new MutationObserver(records=>{
        for(const record of records)for(const node of record.addedNodes)if(node instanceof Element)added.add(node);
        if(!added.size||frame)return;
        frame=requestAnimationFrame(()=>{
          frame=0;
          for(const node of added)if(element!.contains(node))scan(node);
          added.clear();
          for(const target of waiting)if(!element!.contains(target)){observer.unobserve(target);waiting.delete(target);}
        });
      });
      mutations.observe(element,{childList:true,subtree:true});
      stop=()=>{
        window.removeEventListener('scroll',onScroll);
        mutations.disconnect();observer.disconnect();cancelAnimationFrame(frame);
        for(const animation of active)animation.cancel();
        active.clear();waiting.clear();added.clear();
      };
    }
    start();preference.addEventListener('change',start);
    return ()=>{preference.removeEventListener('change',start);stop();};
  },[pathname]);
  // Content stays visible if JavaScript or motion APIs are unavailable.
  return <div ref={root} className="store-page-motion">{children}</div>;
}
