import type { NextRequest } from 'next/server';
import { requireCustomer } from '@/lib/customer-auth';
import { getWorkspace } from '@/lib/firebase-workspace';
import { storeResponse, storeFailure } from '@/lib/store-api';
import { customerOrders } from '@/lib/customer-orders';

// The signed-in customer's own orders for /account. The Firebase rules deny
// every client read, so this reads through Firebase Admin and returns only the
// orders stamped with the verified Google account's uid.
export async function GET(request: NextRequest) {
  try {
    const customer = await requireCustomer(request);
    const data = await getWorkspace();
    return storeResponse({ orders: customerOrders(data.orders, customer.uid) });
  } catch (error) {
    return storeFailure(error);
  }
}
