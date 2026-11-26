"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
const ToastContext = createContext<(message: string) => void>(() => {});
export function AdminToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const sequence = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  function notify(message: string) {
    if (timer.current) clearTimeout(timer.current);
    setToast({ id: ++sequence.current, message });
    timer.current = setTimeout(() => setToast(null), 4000);
  }
  return <ToastContext.Provider value={notify}>{children}
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{toast?.message ?? ""}</div>
    {toast && <aside className="admin-toast admin-brand-toast" key={toast.id} aria-label="Action completed"><span className="admin-toast-icon"><Check size={17}/></span><div><strong>Changes saved</strong><p>{toast.message}</p></div><button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={17}/></button></aside>}
  </ToastContext.Provider>;
}
export function useAdminToast() { return useContext(ToastContext); }
