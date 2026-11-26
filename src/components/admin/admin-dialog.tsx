"use client";
import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { brand } from "@/data/brand";
export function AdminDialog({ open, onClose, title, children, className = "" }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    else if (!open && ref.current?.open) ref.current?.close();
  }, [open]);
  function close() {
    if (ref.current?.querySelector('form[aria-busy="true"]')) return;
    if (ref.current?.querySelector('form[data-image-unsaved="true"]:not([data-discard-handled="true"])') && !window.confirm('Discard your unsaved changes?')) return;
    onClose();
  }
  return <dialog ref={ref} className={`admin-dialog ${className}`} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="admin-dialog-heading"><div><p className="admin-kicker">{brand.name.toUpperCase()} WORKSPACE</p><h2 id={titleId}>{title}</h2></div><button className="icon-button" type="button" aria-label="Close dialog" onClick={close}><X size={20}/></button></div>
    <div className="admin-dialog-content">{children}</div>
  </dialog>;
}
