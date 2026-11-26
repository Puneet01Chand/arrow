'use client';
import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { DeferredImage, uploadAdminImage } from '@/lib/deferred-image';
import './save-feedback.css';
export function useDeferredImage(kind: 'product' | 'banner' | 'category') {
  const [selection] = useState(() => new DeferredImage());
  const [, render] = useState(0);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  useEffect(() => () => selection.clear(), [selection]);
  return {
    selection, error, progress,
    select(file?: File) { if (!file) return; try { selection.select(file); setError(''); render(n => n + 1); } catch (e) { setError((e as Error).message); } },
    clear() { selection.clear(); setError(''); render(n => n + 1); },
    async resolve(saved: string) {
      setError(''); setProgress(null);
      try { const url = await selection.resolve(saved, file => uploadAdminImage(file, kind, setProgress)); render(n => n + 1); return url; }
      catch (e) { setError((e as Error).message); throw new Error(`Image upload failed. ${(e as Error).message} Your image and changes are kept for retry.`); }
    },
  };
}
export type DeferredImageControl = ReturnType<typeof useDeferredImage>;
export function SaveFeedback({stage}: {stage: string}) {
  return stage ? <p className="admin-save-feedback" role="status" aria-live="polite"><LoaderCircle size={18} className="admin-save-spinner"/>{stage}</p> : null;
}
export function useImageSaveGuard(dirty: boolean, busy: boolean) {
  useEffect(() => {
    const unload = (event: BeforeUnloadEvent) => { if (dirty || busy) { event.preventDefault(); event.returnValue = ''; } };
    const navigate = (event: MouseEvent) => {
      const link = (event.target as Element)?.closest?.('a[href]');
      if (!link || (!dirty && !busy)) return;
      if (busy || !window.confirm('Discard your unsaved changes?')) { event.preventDefault(); event.stopPropagation(); }
    };
    const signOut = (event: Event) => {
      if (!(event.target instanceof HTMLFormElement) || !event.target.action.endsWith('/api/admin/logout')) return;
      if (busy || (dirty && !window.confirm('Discard your unsaved changes and sign out?'))) { event.preventDefault(); event.stopPropagation(); }
    };
    document.addEventListener('submit', signOut, true);
    window.addEventListener('beforeunload', unload); document.addEventListener('click', navigate, true);
    return () => { document.removeEventListener('submit', signOut, true); window.removeEventListener('beforeunload', unload); document.removeEventListener('click', navigate, true); };
  }, [dirty, busy]);
  return () => !busy && (!dirty || window.confirm('Discard your unsaved changes?'));
}
