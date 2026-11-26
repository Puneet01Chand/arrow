"use client";
import { SaveFeedback } from "./use-deferred-image";
import { useAdminToast } from "./admin-toast";
import { useRef, useState } from "react";
import { useLocalStore } from "@/components/local/local-store";
import { AdminDialog as Modal } from "./admin-dialog";
import { AdminHeading } from "./admin-heading";
import type { Coupon } from "@/types/local-store";
import { Trash2, AlertTriangle } from "lucide-react";
import { formatPrice } from "@/lib/utils";
export function CouponsManager() {
  const notify = useAdminToast();
  const { state, ready, today, toggleCoupon, deleteCoupon, catalogueOnline } = useLocalStore();
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);
  const deletingRef = useRef(false);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <>
      <AdminHeading
        title="Coupons"
        description="Shared coupon rules applied by coupon code in the shopping bag."
        action={
          <button
            className="button button-dark"
            disabled={!ready || !catalogueOnline || busy}
            onClick={() => setAdding(true)}
          >
            Create coupon
          </button>
        }
      />
      <p className="form-success" role="status">
        {message}
      </p>
      <SaveFeedback stage={busy ? (deleting ? "Deleting coupon…" : "Updating coupon…") : ""}/>
      {actionError && <p role="alert" className="form-error">{actionError}</p>}
      <div className="admin-coupon-summary"><div><span>Total coupons</span><strong>{state.coupons.length}</strong></div><div><span>Active now</span><strong>{state.coupons.filter(coupon => coupon.enabled && today >= coupon.startsAt && today <= coupon.endsAt).length}</strong></div><div><span>Disabled</span><strong>{state.coupons.filter(coupon => !coupon.enabled).length}</strong></div></div>
      <section className="admin-panel table-scroll"><table><caption className="sr-only">Coupon rules</caption><thead><tr><th>Coupon</th><th>Discount</th><th>Minimum spend</th><th>Validity · UTC</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        {state.coupons.map(coupon => {
          const status = !coupon.enabled ? "Disabled" : today > coupon.endsAt ? "Expired" : today < coupon.startsAt ? "Scheduled" : "Active";
          return <tr key={coupon.id}><td><div className="admin-coupon-identity"><strong>{coupon.code}</strong><span>{coupon.name}</span></div></td><td><strong className="admin-discount-value">{coupon.kind === "percent" ? `${coupon.amount}%` : formatPrice(coupon.amount)}</strong></td><td>{formatPrice(coupon.minimum)}</td><td><div className="admin-coupon-period"><span>{coupon.startsAt}</span><span>to {coupon.endsAt}</span></div></td><td><span className={`demo-pill admin-coupon-status ${status.toLowerCase()}`}>{status}</span></td><td><div className="row-actions"><button className="text-button" disabled={busy||!catalogueOnline} onClick={()=>setEditing(coupon)}>Edit<span className="sr-only"> {coupon.code}</span></button><button className="text-button" disabled={busy||!catalogueOnline} onClick={async()=>{setBusy(true);const result=await toggleCoupon(coupon.id);setBusy(false);setActionError(result.error);if(result.error)return;setMessage(`${coupon.code} ${coupon.enabled ? "disabled" : "enabled"}.`);notify(`${coupon.code} ${coupon.enabled ? "disabled" : "enabled"}.`);}}>{coupon.enabled ? "Disable" : "Enable"}<span className="sr-only"> {coupon.code}</span></button><button className="text-button" disabled={busy||!catalogueOnline} onClick={()=>{setActionError("");setDeleting(coupon);}}><Trash2 size={15}/>Delete<span className="sr-only"> {coupon.code}</span></button></div></td></tr>;
        })}
      </tbody></table>{!state.coupons.length && <p className="empty-state">No coupons yet. Create a coupon to configure a discount.</p>}</section>
      <Modal open={!!deleting} title="Delete coupon?" onClose={()=>{if(!deletingRef.current)setDeleting(null);}}>
        <div aria-busy={busy}>
          <AlertTriangle size={24}/>
          <p>Permanently delete <strong>{deleting?.code}</strong>?</p>
          <p>This code will no longer work in the storefront, including bags where it was already applied. Existing orders keep their original discounts. This cannot be undone.</p>
          <SaveFeedback stage={busy ? "Deleting coupon…" : ""}/>
          {actionError&&<p className="form-error" role="alert">{actionError}</p>}
          <div className="form-actions"><button type="button" className="button button-outline" disabled={busy} onClick={()=>setDeleting(null)}>Cancel</button><button type="button" className="button button-dark" disabled={busy||!catalogueOnline} onClick={async()=>{
            if(!deleting||deletingRef.current)return;
            deletingRef.current=true;setBusy(true);setActionError("");
            try{const result=await deleteCoupon(deleting.id);if(result.error){setActionError(result.error);return;}setMessage(`${deleting.code} deleted. This code can no longer be used.`);notify(`${deleting.code} deleted successfully.`);setDeleting(null);}
            catch{setActionError("The coupon could not be deleted. Please retry.");}
            finally{deletingRef.current=false;setBusy(false);}
          }}>{busy?"Deleting…":"Delete coupon"}</button></div>
        </div>
      </Modal>
      <Modal
        open={adding || !!editing}
        onClose={() => {
          setAdding(false);
          setEditing(null);
        }}
        title={editing ? "Edit coupon" : "Create coupon"}
      >
        {(adding || editing) && (
          <CouponForm
            key={editing?.id ?? "new"}
            coupon={editing ?? undefined}
            onSaved={(code) => {
              setAdding(false);
              setEditing(null);
              setMessage(`${code} saved to coupon rules.`);
              notify(`${code} saved to coupon rules.`);
            }}
          />
        )}
      </Modal>
    </>
  );
}
function CouponForm({
  coupon,
  onSaved,
}: {
  coupon?: Coupon;
  onSaved: (code: string) => void;
}) {
  const { saveCoupon } = useLocalStore();
  const [name, setName] = useState(coupon?.name ?? "");
  const [code, setCode] = useState(coupon?.code ?? "");
  const [kind, setKind] = useState<Coupon["kind"]>(coupon?.kind ?? "percent");
  const [amount, setAmount] = useState(String(coupon?.amount ?? 10));
  const [minimum, setMinimum] = useState(String(coupon?.minimum ?? 0));
  const [starts, setStarts] = useState(
    coupon?.startsAt ?? new Date().toISOString().slice(0, 10),
  );
  const [ends, setEnds] = useState(coupon?.endsAt ?? "2026-12-31");
  const [enabled, setEnabled] = useState(coupon?.enabled ?? true);
  const [error, setError] = useState("");
  const [saving,setSaving]=useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if(saving)return;setSaving(true);
    const result = await saveCoupon({
      id: coupon?.id ?? crypto.randomUUID(),
      name: name.trim(),
      code: code.trim().toUpperCase(),
      kind,
      amount: Number(amount),
      minimum: Number(minimum),
      startsAt: starts,
      endsAt: ends,
      enabled,
    });
    setSaving(false);
    setError(result.error);
    if (!result.error) onSaved(code.toUpperCase());
  }
  return (
    <form className="editor-form" onSubmit={submit} aria-busy={saving}>
      <SaveFeedback stage={saving ? "Saving coupon…" : ""}/>
      <label>
        Coupon name
        <input
          required
          maxLength={150}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label>
        Coupon code
        <input
          required
          pattern="[A-Za-z0-9-]+"
          maxLength={30}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
      </label>
      <div className="form-columns">
        <label>
          Discount type
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as Coupon["kind"])}
          >
            <option value="percent">Percentage</option>
            <option value="fixed">Fixed amount (₹)</option>
          </select>
        </label>
        <label>
          Discount amount
          <input
            required
            type="number"
            min="0.01"
            max={kind === "percent" ? 100 : 10000000}
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <label>
          Minimum spend (₹)
          <input
            required
            type="number"
            min="0"
            step="0.01"
            value={minimum}
            onChange={(event) => setMinimum(event.target.value)}
          />
        </label>
        <label>
          Starts on (UTC)
          <input
            required
            type="date"
            value={starts}
            onChange={(event) => setStarts(event.target.value)}
          />
        </label>
        <label>
          Ends on (UTC)
          <input
            required
            type="date"
            value={ends}
            onChange={(event) => setEnds(event.target.value)}
          />
        </label>
      </div>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
        />
        Enabled at checkout
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-dark" type="submit" disabled={saving}>
        Save coupon
      </button>
    </form>
  );
}
