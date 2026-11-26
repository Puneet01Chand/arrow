import type { DemoOrder } from '../types/local-store';
import { orderEmail as legacyEmail } from './order-email-template-v1';
import { displayPhone } from './phone-country';
import { brand } from "../data/brand";
const escape = (value: string) => value.replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]!));
const money = (value: number) => new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR'}).format(value);

// Keep earlier in-flight sends on v1 so an email redesign cannot alter a retry.
export function orderEmail(order: DemoOrder, options: {version?:1|2|3;orderUrl?:string} = {}) {
  if(options.version===1)return legacyEmail(order);
  const test = order.payment?.mode==='test';
  const date = new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata'}).format(new Date(order.createdAt))+' IST';
  const name = order.checkoutDetails?`${order.checkoutDetails.firstName} ${order.checkoutDetails.lastName}`:order.customer;
  const email = order.customerAccount?.email??'';
  const details = order.checkoutDetails;
  const phone = displayPhone(details?.phone);
  const status = order.payment?.status==='captured'?'Paid (captured)':order.payment?.status??'Unpaid';
  const subject = `${test?'[TEST MODE] ':''}New order received (#${order.id})`;
  const preview = `An order has been placed on your site.${test?' TEST MODE — simulated payment.':''}`;
  const delivery = details?`${details.address}\n${details.city}, ${details.region} ${details.postalCode}\n${details.country}`:'Not provided';
  // Tax is included in the recorded prices; no separate tax amount is recorded.
  const shipping = order.deliveryFee??0;
  const text = `${brand.name.toUpperCase()}\nNew Order Received!\n${preview}\nOrder #${order.id}${options.orderUrl?`\nView Order: ${options.orderUrl}`:''}\n\nOrder Information\nOrder ID: ${order.id}\nPlaced: ${date}\nTotal Cost: ${money(order.total)}\nPayment Status: ${status}\nPayment Method: Razorpay${test?' · TEST MODE':''}\n\nCustomer Information\n${name}\n${email}\n${phone}\n\nDelivery Information\n${name}\n${delivery}\nDelivery Method: Standard delivery within India\n\nOrder Details\n${order.lines.map(line=>`${line.name}${line.variant?` (${line.variant})`:''}\nQuantity: ${line.quantity} · Unit price: ${money(line.unitPrice)} · Line total: ${money(line.quantity*line.unitPrice)}`).join('\n\n')}\n\nSubtotal: ${money(order.subtotal)}${order.discount?`\nDiscount: −${money(order.discount)}`:''}\nShipping: ${money(shipping)}\nTax: Included in prices\nTotal: ${money(order.total)}`;
  const paragraph = 'margin:0 0 8px;font-size:13px;line-height:1.6;';
  const heading = 'margin:0 0 14px;font-size:15px;line-height:1.4;color:#222222;';
  const contact = `${phone?`<p style="${paragraph}"><a href="tel:${escape(details!.phone)}" style="color:#2669b5;text-decoration:none">${escape(phone)}</a></p>`:''}${email?`<p style="${paragraph}word-break:break-word;"><a href="mailto:${escape(email)}" style="color:#2669b5;text-decoration:none">${escape(email)}</a></p>`:''}`;
  const address = details?`${escape(details.address)}<br>${escape(details.city)}<br>${escape(details.region)}<br>${escape(details.postalCode)}<br>${escape(details.country)}`:'Not provided';
  const lines = order.lines.map(line=>`<tr><td style="padding:12px 12px 12px 0;vertical-align:top;width:52%;font-size:13px;line-height:1.6;word-break:break-word"><strong>${escape(line.name)}</strong>${line.variant?`<br><span style="color:#666666">${escape(line.variant)}</span>`:''}<p style="margin:12px 0 0">Price: ${money(line.unitPrice)}</p></td><td style="padding:12px 8px;vertical-align:top;width:16%;white-space:nowrap;font-size:13px">Qty: ${line.quantity}</td><td align="right" style="padding:12px 0;vertical-align:top;width:32%;white-space:nowrap;font-size:13px"><strong>${money(line.quantity*line.unitPrice)}</strong></td></tr>`).join('');
  const totalRow = (label:string,amount:string,bold=false) => `<tr><td style="padding:${bold?'14px':'6px'} 0;font-size:${bold?'17':'13'}px;${bold?'font-weight:bold;':''}">${label}</td><td align="right" style="padding:${bold?'14px':'6px'} 0;font-size:${bold?'17':'13'}px;${bold?'font-weight:bold;':''}">${amount}</td></tr>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>New Order Received!</title><style>@media only screen and (max-width:480px){.email-outer{padding:12px 0!important}.email-body{padding:22px 18px!important}.email-header{padding:28px 18px!important}.email-column{display:block!important;width:100%!important;padding:0 0 22px!important}.email-title{font-size:24px!important}}</style></head>
<body style="margin:0;padding:0;background:#f4f4f4;color:#222222;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%">
<div style="display:none;font-size:1px;color:#f4f4f4;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">${escape(preview)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" class="email-outer" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border:1px solid #e7e7e7"><tr><td class="email-body" style="padding:28px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" class="email-header" style="padding:30px 20px;background:#5397df;color:#ffffff">
<h1 class="email-title" style="margin:0 0 12px;font-size:28px;line-height:1.25;color:#ffffff">New Order Received!</h1><p style="${paragraph}color:#ffffff">An order has been placed on your site.</p><p style="margin:12px 0 22px;font-size:17px;font-weight:bold;color:#ffffff">Order #${escape(order.id)}</p>
${options.orderUrl?`<table role="presentation" cellspacing="0" cellpadding="0"><tr><td align="center" style="border:1px solid #ffffff;border-radius:4px"><a href="${escape(options.orderUrl)}" style="display:inline-block;padding:12px 22px;font-size:13px;line-height:1.4;color:#ffffff;text-decoration:none">View Order</a></td></tr></table>`:''}
${test?'<p style="margin:18px 0 0;font-size:12px;font-weight:bold;color:#ffffff">TEST MODE — simulated payment. No dispatch.</p>':''}
</td></tr></table>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td colspan="2" style="padding:24px 0 0"><h2 style="${heading}">Order Information</h2></td></tr><tr>
<td class="email-column" width="50%" style="width:50%;vertical-align:top;padding:0 18px 28px 0"><p style="${paragraph}"><strong>Order</strong> #${escape(order.id)}</p><p style="${paragraph}"><strong>Placed:</strong> ${escape(date)}</p></td>
<td class="email-column" width="50%" style="width:50%;vertical-align:top;padding:0 0 28px"><p style="${paragraph}"><strong>Total Cost:</strong> ${money(order.total)}</p><p style="${paragraph}"><strong>Payment Status:</strong> ${escape(status)}</p><p style="${paragraph}"><strong>Payment Method:</strong> Razorpay${test?' · TEST MODE':''}</p></td>
</tr><tr>
<td class="email-column" width="50%" style="width:50%;vertical-align:top;padding:0 18px 24px 0"><h2 style="${heading}">Customer Information</h2><p style="${paragraph}">${escape(name)}</p>${contact}</td>
<td class="email-column" width="50%" style="width:50%;vertical-align:top;padding:0 0 24px"><h2 style="${heading}">Delivery Information</h2><p style="${paragraph}">${escape(name)}</p><p style="${paragraph}">${address}</p><h3 style="margin:16px 0 8px;font-size:14px">Delivery Method</h3><p style="${paragraph}">Standard delivery<br>Within India</p></td>
</tr></table>
<div style="border-top:1px solid #b8b8b8;padding-top:24px"><h2 style="${heading}">Order Details</h2><table width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed"><tbody>${lines}</tbody></table></div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;padding-top:16px;border-top:1px solid #b8b8b8;border-bottom:1px solid #b8b8b8">${totalRow('Subtotal',money(order.subtotal))}${order.discount?totalRow('Discount',`−${money(order.discount)}`):''}${totalRow('Shipping',money(shipping))}${totalRow('Tax','Included in prices')}${totalRow('Total',money(order.total),true)}</table>
</td></tr></table></td></tr></table></body></html>`;
  return {subject,html,text};
}
