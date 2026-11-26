"use client";
import type { useCustomerAuth } from './use-customer-auth';
import './checkout-auth.css';
export function GoogleSignIn({auth,onSignOut,disabled=false}:{disabled?:boolean;auth:ReturnType<typeof useCustomerAuth>;onSignOut:()=>void}) {
  return <section className="checkout-auth" aria-label="Customer sign-in" aria-busy={auth.loading||auth.busy}>
    {auth.loading?<p role="status">Checking your sign-in…</p>:auth.customer?<>
      <p className="eyebrow">SIGNED IN WITH GOOGLE</p><strong role="status">Welcome, {auth.customer.name}</strong>
      <p className="checkout-auth-email">{auth.customer.email}</p>
      <button type="button" className="text-button" disabled={auth.busy||disabled} onClick={onSignOut}>{auth.busy?'Signing out…':'Sign out'}</button>
    </>:<><strong>Sign in to continue</strong><p>Your bag stays with you when you log in.</p>
      <button type="button" className="button button-outline checkout-google-button" disabled={auth.busy||disabled} onClick={()=>void auth.signIn()}>
        <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.9-3.6-11.5-8.4H5.7v5.2A20.4 20.4 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.5 27.6a12 12 0 0 1 0-7.2v-5.2H5.7a20 20 0 0 0 0 17.6l6.8-5.2Z"/><path fill="#EA4335" d="M24 12c3 0 5.6 1 7.7 3l5.8-5.8A19.5 19.5 0 0 0 24 4 20.4 20.4 0 0 0 5.7 15.2l6.8 5.2C14.1 15.6 18.7 12 24 12Z"/></svg>
        {auth.busy?'Signing in…':'Continue with Google'}
      </button></>}
    {auth.error&&<p className="form-error checkout-login-error" role="alert">{auth.error}</p>}
  </section>;
}
