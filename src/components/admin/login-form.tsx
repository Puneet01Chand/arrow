"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { adminOrderId, adminOrderPath } from "@/lib/admin-order-link";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { brand } from "@/data/brand";
export function AdminLoginForm() {
  const router = useRouter();
  const requestedOrder=adminOrderId(useSearchParams().get("order"));
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [visible, setVisible] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "Unable to sign in."); setPending(false); return; }
      router.replace(requestedOrder?adminOrderPath(requestedOrder):"/admin");
      router.refresh();
    } catch { setError("Connection interrupted. Please try again."); setPending(false); }
  }
  return <form className="admin-login-form" onSubmit={submit}>
    <label>Email address<input name="email" type="email" autoComplete="username" required maxLength={254} placeholder="Your admin email" /></label>
    <label>Password<div className="admin-password-field"><input name="password" type={visible ? "text" : "password"} autoComplete="current-password" required maxLength={256} placeholder="Enter your password"/><button type="button" className="icon-button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark admin-sign-in" disabled={pending} type="submit">{pending ? "Signing in…" : "Sign in to workspace"}<ArrowRight size={18}/></button>
    <p className="admin-login-security"><LockKeyhole size={13}/> Private access for the {brand.name} team.</p>
  </form>;
}
