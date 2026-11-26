import { createHmac, timingSafeEqual } from 'node:crypto';
export function validRazorpaySignature(body:string,signature:unknown,secret:string) {
  if(typeof signature!=='string'||!/^[a-fA-F0-9]{64}$/.test(signature)||!secret)return false;
  return timingSafeEqual(createHmac('sha256',secret).update(body).digest(),Buffer.from(signature,'hex'));
}
