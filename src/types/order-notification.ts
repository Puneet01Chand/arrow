export interface OrderNotification {
  provider?: 'resend'|'gmail';
  sendStartedAt?: string;
  payloadHash?: string;
  receipt?: Pick<import('./local-store').DemoOrder,'id'|'customer'|'customerAccount'|'checkoutDetails'|'createdAt'|'status'|'lines'|'subtotal'|'discount'|'total'|'deliveryFee'|'coupon'|'payment'>;
  status: 'pending' | 'sent' | 'failed';
  attempts: number;
  templateVersion?: 1 | 2 | 3 | 4;
  token?: string;
  leaseUntil?: number;
  firstAttemptAt?: number;
  nextAttemptAt?: number;
  lastAttemptAt?: string;
  resendId?: string;
  sentAt?: string;
  errorCode?: string;
  // Freeze the sender/recipient across idempotent retries, even if env vars change.
  envelope?: { from: string; to: string; siteUrl?: string };
}
