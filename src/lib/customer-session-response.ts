import type { OrderCustomer } from '../types/local-store';

// Hosts and network intermediaries can return empty or HTML error responses.
// Never expose their contents (or a raw JSON parser exception) in checkout.
export async function readCustomerSession(response: Response, method: 'GET'|'POST'|'DELETE'): Promise<OrderCustomer|null> {
  if (method === 'GET' && response.status === 401) return null;
  const text = await response.text();
  let data: unknown;
  try { data = text.trim() ? JSON.parse(text) : null; } catch { data = null; }
  const payload = data && typeof data === 'object' && !Array.isArray(data) ? data as Record<string,unknown> : null;
  if (!response.ok) {
    if (typeof payload?.error === 'string' && payload.error.trim()) throw new Error(payload.error);
    if (response.status === 401) throw new Error('Your sign-in could not be verified. Please sign in with Google again.');
    if (response.status === 403) throw new Error('Google sign-in was blocked for this request. Refresh the page and try again.');
    if (response.status === 404) throw new Error('Google sign-in is not available in this deployment. Please contact the store.');
    throw new Error('The sign-in service is temporarily unavailable. Please try again shortly.');
  }
  if (payload && payload.customer === null && method !== 'POST') return null;
  const customer = payload?.customer;
  if (customer && typeof customer === 'object' && !Array.isArray(customer)) {
    const value = customer as Record<string,unknown>;
    if (typeof value.uid === 'string' && value.uid && typeof value.name === 'string' && value.name && typeof value.email === 'string' && value.email) {
      return {uid:value.uid,name:value.name,email:value.email};
    }
  }
  throw new Error('The sign-in service returned an incomplete response. Please refresh and try again.');
}
