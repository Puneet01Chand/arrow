import { cartChange, readCommerce } from './cloud-commerce';
import { CatalogueError } from './cloud-catalogue';

type DatabaseRequest = (init?: RequestInit, path?: string) => Promise<Response>;
export function isCartOnlyCommand(command: unknown): boolean {
  return !!command && typeof command === 'object' && 'action' in command &&
    ['add', 'set', 'remove', 'clear', 'coupon', 'removeCoupon', 'importCart'].includes(String(command.action));
}

// Only checkout needs an atomic write across orders and carts.
// Ordinary edits use the shopper's existing cart path, leaving other data untouched.
export async function persistCart(request: DatabaseRequest, shopper: string, command: unknown) {
  if (!/^[a-f0-9]{32}$/.test(shopper) || !isCartOnlyCommand(command)) throw new CatalogueError('Choose a valid cart action.');
  const path = `carts/${shopper}`;
  // A single catalogue read avoids opening several slow database connections.
  // Only products/coupons are used; no unrelated records are rewritten or returned.
  const [catalogue, initialCart] = await Promise.all([
    request(), request({headers:{'X-Firebase-ETag':'true'}}, path),
  ]);
  if (!catalogue.ok) throw new CatalogueError('The database is temporarily unavailable. Please retry.', 502);
  const raw = await catalogue.json();
  const products = raw?.products;
  const coupons = raw?.coupons;
  let current = initialCart;
  for (let attempt = 0; attempt < 5; attempt++) {
    if (!current.ok && current.status !== 412) throw new CatalogueError('Your bag could not be loaded. Please retry.', 502);
    const etag = current.headers.get('etag');
    if (!etag) throw new CatalogueError('Your bag version could not be confirmed. Please retry.', 502);
    const savedCart = await current.json();
    const data = readCommerce({version:raw?.version, products, coupons, carts:savedCart ? {[shopper]:savedCart} : {}});
    const changed = cartChange(data, shopper, command).data;
    const cart = changed.carts[shopper];
    const response = await request({method:'PUT', headers:{'Content-Type':'application/json','if-match':etag}, body:JSON.stringify(cart)}, path);
    // Firebase returns the latest cart and ETag on conflict; retry without another GET.
    if (response.status === 412) { current = response; continue; }
    if (!response.ok) throw new CatalogueError('Your bag could not be saved. Please retry.', 502);
    return {cart:cart.items, couponCode:cart.couponCode, coupons:data.coupons.filter(c=>c.code===cart.couponCode)};
  }
  throw new CatalogueError('Your bag is being updated in another window. Please retry.', 409);
}
