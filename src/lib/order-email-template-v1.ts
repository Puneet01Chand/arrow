import type { DemoOrder } from '../types/local-store';
import { brand } from "../data/brand";
const escape = (value: string) => value.replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]!));
const money = (value: number) => new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR'}).format(value);
// Keep v1 deterministic: retries must have exactly the same Resend payload.
export function orderEmail(order: DemoOrder) {
  const mode = order.payment?.mode === 'test' ? 'TEST MODE · ' : '';
  const date = new Intl.DateTimeFormat('en-IN', {dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(order.createdAt)) + ' IST';
  const name = order.checkoutDetails ? `${order.checkoutDetails.firstName} ${order.checkoutDetails.lastName}` : order.customer;
  const email = order.customerAccount?.email ?? '';
  const payment = `Razorpay${order.payment?.mode === 'test' ? ' · TEST MODE' : ''}`;
  const status = order.payment?.status ?? 'unknown';
  const subject = `${mode}New Order Received – ${brand.legalName} | Order #${order.id}`;
  const text = `${brand.legalName}\n${mode}New Order Received\nOrder ID: ${order.id}\nOrder date: ${date}\nCustomer: ${name}\nEmail: ${email}\n\n${order.lines.map(line=>`${line.name} — Quantity: ${line.quantity}`).join('\n')}\n\nTotal: ${money(order.total)}\nPayment method: ${payment}\nPayment status: ${status}`;
  const rows = order.lines.map(line=>`<tr><td style="padding:12px 0;border-bottom:1px solid #eeeeee">${escape(line.name)}</td><td align="right" style="padding:12px 0;border-bottom:1px solid #eeeeee">${line.quantity}</td></tr>`).join('');
  const html = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>New Order Received</title></head><body style="margin:0;background:#f4f4f4;font-family:Arial,sans-serif;color:#2F2F2F"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#FFFFFF"><tr><td style="padding:24px;background:#0D0D0D;border-top:4px solid #A6CE39;color:#FFFFFF"><strong style="font-size:20px">${brand.legalName}</strong></td></tr><tr><td style="padding:24px"><p style="color:#2F2F2F;font-size:12px;font-weight:bold">${mode ? 'TEST MODE' : 'ORDER NOTIFICATION'}</p><h1 style="font-size:24px;margin:8px 0 16px">New Order Received</h1><p style="font-size:20px;font-weight:bold">Order #${escape(order.id)}</p><p style="font-size:14px;line-height:1.6">${escape(date)}<br>${escape(name)}<br><a href="mailto:${escape(email)}" style="color:#2F2F2F;word-break:break-all">${escape(email)}</a></p><table width="100%" cellspacing="0" cellpadding="0" style="font-size:14px"><thead><tr><th align="left">Product</th><th align="right">Quantity</th></tr></thead><tbody>${rows}</tbody></table><p style="padding:16px;background:#A6CE39;color:#0D0D0D;font-size:20px"><strong>Total: ${money(order.total)}</strong></p><p style="font-size:14px;line-height:1.7">Payment method: ${escape(payment)}<br>Payment status: <strong>${escape(status)}</strong></p></td></tr></table></td></tr></table></body></html>`;
  return {subject,html,text};
}
