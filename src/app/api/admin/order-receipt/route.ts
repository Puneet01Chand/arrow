import { NextRequest } from 'next/server';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { requireAdmin,storeFailure } from '@/lib/store-api';
import { getWorkspace } from '@/lib/firebase-workspace';
import { adminOrderId } from '@/lib/admin-order-link';
import { CatalogueError } from '@/lib/cloud-catalogue';
import { receiptHtml } from '@/lib/order-receipt';
import { receiptPdf } from '@/lib/order-receipt-pdf';
export async function GET(request:NextRequest) {
  try {
    requireAdmin(request);
    const id=adminOrderId(request.nextUrl.searchParams.get('order'));
    if(!id)throw new CatalogueError('A valid order reference is required.');
    const data=await getWorkspace(),order=data.orders.find(o=>o.id===id);
    if(!order)throw new CatalogueError('Order not found.',404);
    const headers:Record<string,string>={'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
    if(request.nextUrl.searchParams.get('format')==='pdf') {
      const [font,logo]=await Promise.all([readFile(path.join(process.cwd(),'public/fonts/receipt-geist.ttf')),readFile(path.join(process.cwd(),'public/brand/aerovate-badge.png'))]);
      const bytes=await receiptPdf(order,font,logo);
      return new Response(Buffer.from(bytes),{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="Receipt-${id}.pdf"`}});
    }
    const nonce=randomBytes(18).toString('base64');
    return new Response(receiptHtml(order,nonce),{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':`default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'self'; form-action 'none'`}});
  }catch(error){return storeFailure(error);}
}
