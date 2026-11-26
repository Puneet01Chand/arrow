import type { CartItem } from '../types/local-store';

export function previewCartAdds(cart: CartItem[], pending: CartItem[]): CartItem[] {
  const items = cart.map(item => ({...item}));
  for (const addition of pending) {
    const item = items.find(item => item.slug === addition.slug && item.variantId === addition.variantId);
    if (item) item.quantity += addition.quantity;
    else items.push({slug:addition.slug,variantId:addition.variantId,quantity:addition.quantity});
  }
  return items;
}
