// Only an order reference is carried through sign-in, never an arbitrary return URL.
export function adminOrderId(value:unknown):string|null {
  return typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9-]{0,99}$/.test(value)?value:null;
}
export function adminOrderPath(value:unknown) {
  const id=adminOrderId(value);
  return id?`/admin/orders?order=${encodeURIComponent(id)}`:'/admin/orders';
}
