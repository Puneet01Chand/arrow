"use client";
import { useCart } from "@/frontend/lib/cart.jsx";

// The Aerovate cart (src/frontend/lib/cart.jsx), typed for the TypeScript pages.
// Lines live in the store's real cart, synced to Firebase and paid at checkout.
export interface StoreCart {
  count: number;
  error: string;
  qtyOf: (slug: string, variantId: string) => number;
  setQty: (slug: string, variantId: string, quantity: number) => { error?: string } | undefined;
  fly: (from: Element) => void;
  open: () => void;
}

export function useStoreCart(): StoreCart {
  const cart = useCart();
  if (!cart) throw new Error("CartProvider required");
  return cart as StoreCart;
}
