import { PDFDocument, StandardFonts, rgb, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { DemoOrder } from '../types/local-store';
import { displayPhone } from './phone-country';
import { paymentLabel } from './order-payment';
import { fulfilmentLabel } from './order-fulfilment';
import { receiptDate,receiptMoney } from './order-receipt';
import { brand } from "../data/brand";
export async function receiptPdf(order:DemoOrder,fontBytes:Uint8Array,logoBytes?:Uint8Array) {
  const doc=await PDFDocument.create();doc.registerFontkit(fontkit);
  const font=await doc.embedFont(fontBytes,{subset:true});
  const footerFont=await doc.embedFont(StandardFonts.HelveticaBold);
  const logo=logoBytes?await doc.embedPng(logoBytes):undefined;
  doc.setCreationDate(new Date(order.createdAt));doc.setModificationDate(new Date(order.createdAt));
  doc.setTitle(`Receipt ${order.id} - ${brand.legalName}`);doc.setAuthor(brand.legalName);
  const ink=rgb(.09,.13,.16),muted=rgb(.36,.4,.44),lime=rgb(.65,.81,.22);
  let page:PDFPage,y=0;
  function newPage(){page=doc.addPage([595.28,841.89]);y=792;if(logo)page.drawImage(logo,{x:42,y:y-7,width:30,height:30});page.drawText(brand.legalName,{x:logo?84:42,y,size:15,font,color:ink});page.drawText(`Receipt #${order.id}`,{x:340,y,size:10,font,color:muted});y-=28;page.drawLine({start:{x:42,y},end:{x:553,y},thickness:2,color:lime});y-=25;}
  function ensure(height:number){if(y-height<55)newPage();}
  function wrap(value:string,width:number,size:number){const lines:string[]=[];for(const paragraph of value.split(/\r?\n/)){let line='';for(const char of paragraph){if(line&&font.widthOfTextAtSize(line+char,size)>width){lines.push(line.trimEnd());line='';}line+=char;}lines.push(line);}return lines;}
  function text(value:string,{x=42,width=511,size=10,color=ink}:{x?:number;width?:number;size?:number;color?:ReturnType<typeof rgb>}={}){const lines=wrap(value,width,size);for(const line of lines){ensure(size+6);page.drawText(line,{x,y,font,size,color});y-=size+6;}}
  function pair(label:string,value:string,total=false){ensure(total?34:24);if(total){page.drawLine({start:{x:330,y:y+8},end:{x:553,y:y+8},thickness:.7,color:rgb(.8,.83,.85)});y-=10;}const size=total?14:10;page.drawText(label,{x:330,y,size,font,color:ink});page.drawText(value,{x:553-font.widthOfTextAtSize(value,size),y,size,font,color:ink});y-=total?29:23;}
  newPage();
  text('ORDER RECEIPT',{size:22});text(`#${order.id} · ${receiptDate(order.createdAt)}`,{color:muted});text(`${paymentLabel(order)} · ${fulfilmentLabel(order)}`,{color:muted});y-=12;
  text('CUSTOMER',{size:11});text(order.customer);if(order.customerAccount?.email)text(order.customerAccount.email);if(order.checkoutDetails)text(displayPhone(order.checkoutDetails.phone));y-=12;
  if(order.checkoutDetails){const a=order.checkoutDetails;text('DELIVERY ADDRESS',{size:11});text(`${a.firstName} ${a.lastName}\n${a.address}\n${a.city}, ${a.region} ${a.postalCode}\n${a.country}`);y-=15;}
  function tableHeading(){ensure(45);page.drawRectangle({x:42,y:y-10,width:511,height:28,color:rgb(.95,.97,.93)});for(const [label,x]of [['PRODUCT',50],['QTY',340],['UNIT PRICE',390],['AMOUNT',490]] as const)page.drawText(label,{x,y,font,size:9,color:muted});y-=30;}
  tableHeading();
  for(const line of order.lines){
    const lines=wrap(line.name,270,10),variant=wrap(line.variant,270,9);const rowHeight=Math.max(34,(lines.length+variant.length)*15+14);
    if(rowHeight<650&&y-rowHeight<55){newPage();tableHeading();}
    const startY=y;
    // Very long names may span pages; line amounts stay alongside their first line.
    page!.drawText(String(line.quantity),{x:345,y:startY,font,size:10,color:ink});
    for(const [value,right]of [[receiptMoney(line.unitPrice),459],[receiptMoney(line.quantity*line.unitPrice),545]] as const)page!.drawText(value,{x:right-font.widthOfTextAtSize(value,9),y:startY,font,size:9,color:ink});
    for(const part of lines){ensure(16);page!.drawText(part,{x:50,y,font,size:10,color:ink});y-=15;}
    for(const part of variant){ensure(15);page!.drawText(part,{x:50,y,font,size:9,color:muted});y-=14;}
    y-=14;ensure(5);page!.drawLine({start:{x:42,y:y+4},end:{x:553,y:y+4},thickness:.5,color:rgb(.87,.89,.91)});
  }
  y-=20;ensure(190);pair('Subtotal',receiptMoney(order.subtotal));if(order.discount>0)pair('Discount',`−${receiptMoney(order.discount)}`);pair('Delivery',receiptMoney(order.deliveryFee??0));pair('Tax','Included in prices');pair('Order total',receiptMoney(order.total),true);pair('Amount paid',receiptMoney(order.payment?.status==='captured'?order.total:0));y-=15;
  y-=15;text('Thank you for shopping with us.',{size:12});y-=12;ensure(80);page!.drawLine({start:{x:42,y:y+5},end:{x:553,y:y+5},thickness:.5,color:rgb(.87,.89,.91)});y-=14;
  const globe='M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20 M12 2c-5.3 5-5.3 15 0 20c5.3-5 5.3-15 0-20 M2 12h20';
  const mail='M2 4h20v16H2Z M2 5l10 8 10-8';

  function contact(value:string,x:number,baseline:number,icon:string){
    page!.drawSvgPath(icon,{x,y:baseline+9,scale:.52,borderColor:ink,borderWidth:1.5});
    page!.drawText(value,{x:x+19,y:baseline,font:footerFont,size:8.5,color:ink});
  }
  contact(brand.website,105,y,globe);
  contact(brand.supportEmail,310,y,mail);

  const pages=doc.getPages();pages.forEach((p,index)=>p.drawText(`${index+1} / ${pages.length}`,{x:520,y:28,size:9,font,color:muted}));
  return doc.save();
}
