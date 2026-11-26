import { NextRequest } from 'next/server';
import { CatalogueError } from '@/lib/cloud-catalogue';
import { webhookSecret } from '@/lib/razorpay';
import { validRazorpaySignature } from '@/lib/razorpay-signatures';
import { razorpayService } from '@/lib/razorpay-server';
import { storeFailure, storeResponse } from '@/lib/store-api';
export async function POST(request:NextRequest) {
  try {
    const secret=webhookSecret();
    // Read the exact bytes with a bounded body; no customer session or Origin is required.
    const reader=request.body?.getReader();if(!reader)throw new CatalogueError('Webhook body is required.');
    const chunks:Uint8Array[]=[];let length=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>200_000){await reader.cancel();throw new CatalogueError('Webhook is too large.',413);}chunks.push(value);}}finally{reader.releaseLock();}
    const raw=Buffer.concat(chunks).toString('utf8');
    if(!validRazorpaySignature(raw,request.headers.get('x-razorpay-signature'),secret))throw new CatalogueError('Invalid webhook signature.',400);
    const eventId=request.headers.get('x-razorpay-event-id');
    if(!eventId||eventId.length>128)throw new CatalogueError('Webhook event ID is required.');
    let event:unknown;try{event=JSON.parse(raw);}catch{throw new CatalogueError('Invalid webhook JSON.');}
    return storeResponse(await razorpayService().webhook(event,eventId));
  }catch(error){return storeFailure(error);}
}
