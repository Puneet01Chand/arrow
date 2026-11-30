import 'server-only';
import type { NextRequest } from 'next/server';
import { firebaseAdminApp } from './firebase-admin';
import { CatalogueError } from './cloud-catalogue';
import { customerIdentity } from './customer-identity';
export const CUSTOMER_COOKIE = 'aerovate_customer';
export const CUSTOMER_SESSION_SECONDS = 8 * 60 * 60;

function initializationDiagnostic(error: unknown) {
  const failure = error && typeof error === 'object' ? error as {code?: unknown; name?: unknown; message?: unknown} : {};
  const code = typeof failure.code === 'string' && /^[a-zA-Z0-9_/-]{1,80}$/.test(failure.code) ? failure.code : 'AUTH_INIT_FAILED';
  const errorType = ['Error','TypeError','ReferenceError','SyntaxError','RangeError'].includes(String(failure.name)) ? String(failure.name) : 'Error';
  let message = typeof failure.message === 'string' ? failure.message : 'Unknown initialization error';
  // Initialization can include credential parsing errors. Never log their raw values.
  for (const [name, value] of Object.entries(process.env)) {
    if (value && /FIREBASE|PRIVATE_KEY|SECRET|TOKEN|PASSWORD|CREDENTIAL/i.test(name)) {
      message = message.split(value).join('[redacted]').split(value.replace(/\\n/g, '\n')).join('[redacted]');
    }
  }
  message = message
    .replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/g, '[redacted private key]')
    .replace(/\b[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\b/g, '[redacted token]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted email]')
    .replace(/[\r\n\t]+/g, ' ')
    .slice(0, 400);
  return {code, errorType, message, nodeVersion: process.version};
}

export async function customerAuth() {
  let stage = 'sdk-import';
  try {
    // Load inside the request boundary so SDK startup failures cannot produce an empty 500.
    const authModule = await import('firebase-admin/auth');
    // Deployment bundles can expose CommonJS exports under `default`.
    const getAuth = typeof authModule.getAuth === 'function' ? authModule.getAuth : (authModule as {default?: {getAuth?: typeof authModule.getAuth}}).default?.getAuth;
    if (typeof getAuth !== 'function') throw new TypeError('Firebase Admin Auth getAuth export is unavailable.');
    stage = 'app-initialization';
    const app = firebaseAdminApp();
    stage = 'auth-initialization';
    return getAuth(app);
  } catch(error) {
    console.error('Customer authentication initialization failed.', {stage, ...initializationDiagnostic(error)});
    if(error instanceof CatalogueError)throw error;
    throw new CatalogueError('Google sign-in is temporarily unavailable. Please contact the store.',503);
  }
}
export async function requireCustomer(request: NextRequest) {
  const cookie = request.cookies.get(CUSTOMER_COOKIE)?.value;
  if (!cookie) throw new CatalogueError('Sign in with Google to continue checkout.', 401);
  try {
    const customer = customerIdentity(await (await customerAuth()).verifySessionCookie(cookie, true));
    if (!customer) throw new Error('Invalid provider');
    return customer;
  } catch(error) {
    if(error instanceof CatalogueError && error.status===503)throw error;
    throw new CatalogueError('Your customer session has expired. Please sign in with Google again.', 401);
  }
}
