import { NextRequest } from 'next/server';
import { CUSTOMER_COOKIE, CUSTOMER_SESSION_SECONDS, customerAuth, requireCustomer } from '@/lib/customer-auth';
import { customerIdentity } from '@/lib/customer-identity';
import { CatalogueError } from '@/lib/cloud-catalogue';
import { storeCommand, storeResponse, storeFailure } from '@/lib/store-api';
export async function GET(request: NextRequest) {
  try { return storeResponse({customer: await requireCustomer(request)}); }
  catch(error) {
    // Being signed out is a normal session state, not an API failure.
    if (error instanceof CatalogueError && error.status === 401) return storeResponse({customer:null});
    return storeFailure(error);
  }
}
export async function POST(request: NextRequest) {
  try {
    const input = await storeCommand(request, 20_000);
    if (!input || typeof input !== 'object' || !('idToken' in input) || typeof input.idToken !== 'string' || input.idToken.length > 16_000) throw new CatalogueError('A valid Google sign-in token is required.', 400);
    const auth = await customerAuth();
    let claims;
    try { claims = await auth.verifyIdToken(input.idToken, true); }
    catch { throw new CatalogueError('Google sign-in could not be verified. Please try again.', 401); }
    const customer = customerIdentity(claims);
    if (!customer || Date.now()/1000 - claims.auth_time > 300 || claims.auth_time > Date.now()/1000 + 60) throw new CatalogueError('Please sign in with Google again to continue.', 401);
    let cookie: string;
    try { cookie = await auth.createSessionCookie(input.idToken, {expiresIn:CUSTOMER_SESSION_SECONDS*1000}); }
    catch { throw new CatalogueError('Google sign-in could not start a secure session. Please retry or contact support.',503); }
    const response = storeResponse({customer});
    response.cookies.set(CUSTOMER_COOKIE, cookie, {httpOnly:true, secure:request.nextUrl.protocol==='https:'||process.env.VERCEL==='1', sameSite:'lax', path:'/', maxAge:CUSTOMER_SESSION_SECONDS});
    return response;
  } catch(error) { return storeFailure(error); }
}
export async function DELETE(request: NextRequest) {
  try {
    await storeCommand(request, 1000);
    const response=storeResponse({customer:null});
    response.cookies.set(CUSTOMER_COOKIE,'',{httpOnly:true,secure:request.nextUrl.protocol==='https:'||process.env.VERCEL==='1',sameSite:'lax',path:'/',maxAge:0});
    return response;
  } catch(error) { return storeFailure(error); }
}
