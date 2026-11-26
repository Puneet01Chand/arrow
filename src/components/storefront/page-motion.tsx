'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// Product cards stay visible across scrolling, filtering, and return visits.
const cards = '.category-card,.brand-game';
const blocks = '.page-intro,.editorial-heading,.section-heading,.product-information-heading,.product-story,.care-heading,.care-section,.care-question,.care-contact-note,.contact-details,.contact-court-photo,.home-brand-photo,.home-campaign-photo,.home-brand-copy > *,.home-campaign-copy > *';
const targets = `${cards},${blocks}`;
const excluded = '.product-card,.content-skeleton,.home-loading,.loading-shimmer,[aria-busy="true"],[role="dialog"],dialog,[aria-modal="true"],.campaign-carousel,.is-removing';
const ease = 'cubic-bezier(.22,1,.36,1)';

// Public pages have their own motion so the admin's existing behavior stays independent.
export function PageMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    // Product details and their recommendations should never replay scroll reveals.
    if (pathname.startsWith('/products/') || pathname === '/checkout') return;
    if (!element || !('IntersectionObserver' in window) || !('animate' in Element.prototype)) return;
    const isHome = pathname === '/';
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stop = () => {};

    function start() {
      stop();
      if (preference.matches || !element) return;
      const seen = new WeakSet<Element>();
      const waiting = new Set<Element>();
      const active = new Map<Element, Animation>();
      const added = new Set<Element>();
      let frame = 0;

      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          observer.unobserve(target);
          waiting.delete(target);
          if (target.contains(document.activeElement)) continue;
          // Home sections must never disappear or move after scrolling into view.
          // Start a subtle fade below the screen; skip it entirely on fast scrolls.
          if (isHome && entry.boundingClientRect.top < window.innerHeight) continue;
          const isCard = target.matches(cards);
          const siblings = Array.from(target.parentElement?.children ?? []).filter(child => child.matches(isCard ? cards : blocks));
          const delay = Math.max(0, siblings.indexOf(target) % 4) * (isCard ? 90 : 60);
          const animation = target.animate(isHome ? [
            { opacity: 0.85 },
            { opacity: 1 },
          ] : [
            { opacity: 0, translate: `0 ${isCard ? 40 : 28}px` },
            { opacity: 1, translate: '0 0' },
          ], { duration: isHome ? 320 : isCard ? 900 : 800, delay: isHome ? 0 : delay, easing: ease, fill: 'backwards' });
          active.set(target, animation);
          void animation.finished.then(() => active.delete(target), () => active.delete(target));
        }
      }, { threshold: 0, rootMargin: isHome ? '0px 0px 120px 0px' : '0px 0px -8% 0px' });

      function register(target: Element) {
        if (seen.has(target) || target.closest(excluded)) return;
        // Reveal a whole heading or card once, rather than animating nested content twice.
        if (target.parentElement?.closest(targets)) return;
        seen.add(target);
        const bounds = target.getBoundingClientRect();
        // Preserve the first paint and scroll restoration, including streamed content.
        if (bounds.top < window.innerHeight) return;
        waiting.add(target);
        observer.observe(target);
      }
      function scan(node: Element) {
        if (node.matches(targets)) register(node);
        node.querySelectorAll(targets).forEach(register);
      }
      scan(element);

      const mutations = new MutationObserver(records => {
        for (const record of records) {
          if (record.type === 'attributes') added.add(record.target as Element);
          for (const node of record.addedNodes) if (node instanceof Element) added.add(node);
        }
        if (!added.size || frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          for (const node of added) if (element.contains(node)) scan(node);
          added.clear();
          for (const target of waiting) {
            if (!element.contains(target)) {
              observer.unobserve(target);
              waiting.delete(target);
            }
          }
          for (const [target, animation] of active) {
            if (!element.contains(target)) {
              animation.cancel();
              active.delete(target);
            }
          }
        });
      });
      mutations.observe(element, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-busy'] });
      // Keyboard navigation never waits for an entrance to finish.
      const onFocus = (event: FocusEvent) => {
        for (const [target, animation] of active) {
          if (event.target instanceof Node && target.contains(event.target)) {
            animation.cancel();
            active.delete(target);
          }
        }
      };
      element.addEventListener('focusin', onFocus);
      stop = () => {
        mutations.disconnect();
        observer.disconnect();
        cancelAnimationFrame(frame);
        element.removeEventListener('focusin', onFocus);
        for (const animation of active.values()) animation.cancel();
        active.clear();
        waiting.clear();
        added.clear();
      };
    }

    start();
    preference.addEventListener('change', start);
    return () => {
      preference.removeEventListener('change', start);
      stop();
    };
  }, [pathname]);

  // No hidden-content CSS: everything remains readable without JavaScript or motion APIs.
  return <div ref={root} className="store-page-motion">{children}</div>;
}
