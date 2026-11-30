import type { NextRequest } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { requireCustomer } from '@/lib/customer-auth';
import { getWorkspace } from '@/lib/firebase-workspace';
import { storeFailure } from '@/lib/store-api';
import { adminOrderId } from '@/lib/admin-order-link';
import { CatalogueError } from '@/lib/cloud-catalogue';
import { hasReceipt, ownOrder } from '@/lib/customer-orders';
import { receiptPdf } from '@/lib/order-receipt-pdf';

// PDF receipt for one of the signed-in customer's own paid orders. Someone
// else's order number answers exactly like a missing one.
export async function GET(request: NextRequest) {
  try {
    const customer = await requireCustomer(request);
    const id = adminOrderId(request.nextUrl.searchParams.get('order'));
    if (!id) throw new CatalogueError('A valid order number is required.');
    const order = ownOrder((await getWorkspace()).orders, customer.uid, id);
    if (!order) throw new CatalogueError('Order not found.', 404);
    if (!hasReceipt(order)) throw new CatalogueError('The receipt is ready once your payment is confirmed.', 409);
    const [font, logo] = await Promise.all([
      readFile(path.join(process.cwd(), 'public/fonts/receipt-geist.ttf')),
      readFile(path.join(process.cwd(), 'public/brand/aerovate-badge.png')),
    ]);
    const bytes = await receiptPdf(order, font, logo);
    return new Response(Buffer.from(bytes), {
      headers: {
        'Cache-Control': 'private, no-store',
        Vary: 'Cookie',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Receipt-${id}.pdf"`,
      },
    });
  } catch (error) {
    return storeFailure(error);
  }
}
