"use client";

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { useLocalStore } from "@/components/local/local-store";
import { AssetImage } from "@/components/shared/asset-image";
import type { Product } from "@/types/product";

type Notice = { id: number; product: Product; variant: string; quantity: number; expected: number; source?: DOMRect; destination?: DOMRect };
type Add = (product: Product, variant: string, quantity: number, image: Element | null) => { error: string };
const Feedback = createContext<Add | null>(null);
export function CartFeedbackProvider({ children }: { children: React.ReactNode }) {
  const { state, addToCart } = useLocalStore();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [closing, setClosing] = useState(false);
  const serial = useRef(0);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const committed = !!notice && state.cart.some(item => item.slug === notice.product.slug && item.variantId === notice.variant && item.quantity >= notice.expected);
  function dismiss() {
    setClosing(true);
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    dismissTimer.current = setTimeout(() => setNotice(null), 180);
  }
  useEffect(() => () => { if (dismissTimer.current) clearTimeout(dismissTimer.current); }, []);
  useEffect(() => {
    if (!notice || !committed) return;
    const timer = setTimeout(dismiss, 3800);
    const target = document.querySelector<HTMLElement>("[data-cart-target]");
    let pulse: Animation | undefined;
    const arrival = setTimeout(() => {
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        pulse = target?.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 260 });
    }, 620);
    return () => { clearTimeout(timer); clearTimeout(arrival); pulse?.cancel(); };
  }, [notice, committed]);
  const add: Add = (product, variant, quantity, image) => {
    // Confirm the instant local save; Firebase synchronization runs separately.
    const result = addToCart(product.slug, variant, quantity);
    if(result.error)return result;
    const destination = document.querySelector("[data-cart-target]")?.getBoundingClientRect();
    const source = image?.getBoundingClientRect();
    const visible = (rect?: DOMRect) => rect && rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth;
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    setClosing(false);
    const id=++serial.current;
    setNotice({ id, product, variant, quantity,
      expected: (state.cart.find(item => item.slug === product.slug && item.variantId === variant)?.quantity ?? 0) + quantity,
      source: source && source.bottom > 0 && source.top < innerHeight ? source : undefined,
      destination: visible(destination) ? destination : undefined });
    return result;
  };
  const flight = notice?.source && notice.destination;
  return <Feedback.Provider value={add}>
    {children}
    <div className="sr-only" role="status" aria-atomic="true">{notice && committed && !closing ? <span key={notice.id}>{notice.quantity} × {notice.product.name} added to your cart.</span> : null}</div>
    {notice && committed && <>
      {flight && <div key={`flight-${notice.id}`} className="cart-flight" aria-hidden="true" style={{
        left: notice.source!.left + notice.source!.width / 2 - 28,
        top: Math.max(0, notice.source!.top + notice.source!.height / 2 - 28),
        "--flight-x": `${notice.destination!.left + notice.destination!.width / 2 - (notice.source!.left + notice.source!.width / 2)}px`,
        "--flight-y": `${notice.destination!.top + notice.destination!.height / 2 - Math.max(28, notice.source!.top + notice.source!.height / 2)}px`,
      } as CSSProperties}><AssetImage src={notice.product.image} alt="" sizes="56px" eager /></div>}
      <aside key={notice.id} className={`cart-toast ${closing ? "is-closing" : ""}`} aria-label="Cart confirmation">
        <div className="cart-toast-image"><AssetImage src={notice.product.image} alt="" sizes="56px" eager /></div>
        <div><p><Check size={15} /> Added to your cart</p><span>{notice.quantity} × {notice.product.name}</span><Link href="/cart" onClick={dismiss}>View Cart →</Link></div>
        <button className="icon-button" aria-label="Dismiss cart notification" onClick={dismiss}><X size={17}/></button>
      </aside>
    </>}
  </Feedback.Provider>;
}
export function useCartFeedback() {
  const add = useContext(Feedback);
  if (!add) throw new Error("CartFeedbackProvider required");
  return add;
}
