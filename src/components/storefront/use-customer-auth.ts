'use client';
import { useEffect, useRef, useState } from 'react';
import type { Auth } from 'firebase/auth';
import type { OrderCustomer } from '@/types/local-store';
import { readCustomerSession } from '@/lib/customer-session-response';

async function sessionRequest(method: 'GET'|'POST'|'DELETE', body?: object, signal?: AbortSignal) {
  const response=await fetch('/api/auth/customer', {method,credentials:'same-origin',cache:'no-store',signal,
    ...(method!=='GET'?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body??{})}:{})});
  return readCustomerSession(response,method);
}
export function useCustomerAuth(enabled:boolean) {
  const [customer,setCustomer]=useState<OrderCustomer|null>(null);
  const [loading,setLoading]=useState(enabled);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const auth=useRef<Promise<Auth>|null>(null);
  useEffect(()=>{
    if(!enabled)return;
    const controller=new AbortController();
    // Preload the SDK before the click so Google opens promptly from the user's gesture.
    auth.current=import('@/lib/firebase-client').then(module=>module.googleCustomerAuth());
    void auth.current.catch(()=>{});
    void sessionRequest('GET',undefined,controller.signal).then(setCustomer).catch(failure=>{
      if(!controller.signal.aborted)setError(failure instanceof Error?failure.message:'Unable to check your sign-in. Please retry.');
    }).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[enabled]);
  async function signIn() {
    if(busy)return;
    setBusy(true);setError('');
    let firebaseAuth:Auth|undefined;
    try {
      const {GoogleAuthProvider,signInWithPopup,signOut}=await import('firebase/auth');
      firebaseAuth=await auth.current!;
      const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
      const result=await signInWithPopup(firebaseAuth,provider);
      try { setCustomer(await sessionRequest('POST',{idToken:await result.user.getIdToken()})); }
      finally { await signOut(firebaseAuth); }
    } catch(failure) {
      const code=(failure as {code?:string})?.code;
      const messages:Record<string,string>={
        'auth/popup-closed-by-user':'Login cancelled. Your bag is unchanged. Please try again.',
        'auth/cancelled-popup-request':'Another sign-in window is already open. Please finish there.',
        'auth/popup-blocked':'Allow pop-ups for this site, then try Google sign-in again.',
        'auth/unauthorized-domain':'Google sign-in is not enabled for this website address. Please contact the store.',
        'auth/network-request-failed':'Login failed. Check your connection and try again.',
      };
      setError(messages[code??'']??(code?'Login failed. Google sign-in is unavailable. Please try again.':failure instanceof Error?`Login failed. ${failure.message}`:'Login failed. Please retry.'));
    } finally {setBusy(false);}
  }
  async function signOut() {
    if(busy)return;
    setBusy(true);setError('');
    try {await sessionRequest('DELETE');setCustomer(null);}catch(failure){setError(failure instanceof Error?failure.message:'Could not sign out. Please retry.');}finally{setBusy(false);}
  }
  return {customer,loading,busy,error,signIn,signOut,expire:()=>setCustomer(null)};
}
