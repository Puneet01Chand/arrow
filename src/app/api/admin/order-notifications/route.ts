import { NextRequest } from 'next/server';
import { requireAdmin, storeCommand, storeFailure, storeResponse } from '@/lib/store-api';
import { CatalogueError } from '@/lib/cloud-catalogue';
import { notifyOrder,notifyCustomerOrder } from '@/lib/firebase-order-notifications';
export async function POST(request:NextRequest) {
  try {
    requireAdmin(request);
    const input=await storeCommand(request,1000);
    if(!input||typeof input!=='object'||!('orderId' in input)||typeof input.orderId!=='string'||!/^SW\d{6}$/.test(input.orderId))throw new CatalogueError('A valid order ID is required.');
    if('audience' in input&&input.audience!=='customer'&&input.audience!=='team')throw new CatalogueError('Choose a valid email recipient.');
    return storeResponse({notification:await ('audience' in input&&input.audience==='customer'?notifyCustomerOrder:notifyOrder)(input.orderId)});
  } catch(error) {return storeFailure(error);}
}
