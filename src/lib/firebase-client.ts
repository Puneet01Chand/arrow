'use client';
import { getApps, initializeApp } from 'firebase/app';
import { getAuth, inMemoryPersistence, setPersistence } from 'firebase/auth';
export async function googleCustomerAuth() {
  const apiKey=process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain=process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId=process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const appId=process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  if (!apiKey || !authDomain || !projectId || !appId) throw new Error('Google sign-in is not configured. Please contact the store.');
  const app=getApps().find(app=>app.name==='aerovate-customer')??initializeApp({apiKey,authDomain,projectId,appId},'aerovate-customer');
  const auth=getAuth(app);
  // The server owns the session; do not retain refresh tokens in browser storage.
  await setPersistence(auth,inMemoryPersistence);
  return auth;
}
