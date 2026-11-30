import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { DemoOrder } from '../types/local-store';
import { customerReceiptEmail } from './customer-receipt-email';
export async function customerReceiptMessage(order:DemoOrder) {
  const [{receiptPdf},font,logo]=await Promise.all([
    import('./order-receipt-pdf'),
    readFile(path.join(process.cwd(),'public/fonts/receipt-geist.ttf')),
    readFile(path.join(process.cwd(),'public/brand/aerovate-badge.png')),
  ]);
  return customerReceiptEmail(order,await receiptPdf(order,font,logo));
}
