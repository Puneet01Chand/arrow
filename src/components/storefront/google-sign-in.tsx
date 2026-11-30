"use client";
import type { useCustomerAuth } from './use-customer-auth';

export function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.9-3.6-11.5-8.4H5.7v5.2A20.4 20.4 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.5 27.6a12 12 0 0 1 0-7.2v-5.2H5.7a20 20 0 0 0 0 17.6l6.8-5.2Z" />
      <path fill="#EA4335" d="M24 12c3 0 5.6 1 7.7 3l5.8-5.8A19.5 19.5 0 0 0 24 4 20.4 20.4 0 0 0 5.7 15.2l6.8 5.2C14.1 15.6 18.7 12 24 12Z" />
    </svg>
  );
}

// Google sign-in for checkout and /account, in the Night Court kit.
export function GoogleSignIn({
  auth,
  onSignOut,
  disabled = false,
  intro = 'Sign in with Google to pay and to see your orders later. Your cart stays as it is.',
}: {
  disabled?: boolean;
  auth: ReturnType<typeof useCustomerAuth>;
  onSignOut: () => void;
  intro?: string;
}) {
  return (
    <div className="signin" aria-busy={auth.loading || auth.busy}>
      {auth.loading ? (
        <p className="signin__status" role="status">
          Checking your sign-in…
        </p>
      ) : auth.customer ? (
        <div className="signin__who">
          <span className="signin__avatar" aria-hidden="true">
            {(auth.customer.name || auth.customer.email).slice(0, 1).toUpperCase()}
          </span>
          <span className="signin__text">
            <strong role="status">Signed in as {auth.customer.name}</strong>
            <span>{auth.customer.email}</span>
          </span>
          <button type="button" className="link signin__out" disabled={auth.busy || disabled} onClick={onSignOut}>
            {auth.busy ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      ) : (
        <>
          <p className="signin__intro">{intro}</p>
          <button type="button" className="btn btn--ghost signin__google" disabled={auth.busy || disabled} onClick={() => void auth.signIn()}>
            <GoogleMark />
            {auth.busy ? 'Signing in…' : 'Continue with Google'}
          </button>
        </>
      )}
      {auth.error && (
        <p className="cfield__error" role="alert">
          {auth.error}
        </p>
      )}
    </div>
  );
}
