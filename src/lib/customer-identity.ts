import type { OrderCustomer } from '@/types/local-store';
// Accept only claims verified by Firebase Admin, never profile fields from a request body.
export function customerIdentity(claims: { uid: string; email?: string; email_verified?: boolean; name?: string; firebase?: { sign_in_provider?: string } }): OrderCustomer | null {
  if (claims.firebase?.sign_in_provider !== 'google.com' || claims.email_verified !== true ||
      !claims.uid || claims.uid.length > 128 || !claims.email || claims.email.length > 320) return null;
  return {uid: claims.uid, email: claims.email, name: (claims.name?.trim() || claims.email).slice(0,150)};
}
