"use client";
import { useState } from "react";
import { Package, ShoppingBag, Ticket, ShieldCheck, Database, RotateCcw } from "lucide-react";
import { useLocalStore } from "@/components/local/local-store";
import { AdminDialog } from "./admin-dialog";
import { AdminHeading } from "./admin-heading";
import { useAdminToast } from "./admin-toast";
export function LocalSettings() {
  const { state, ready, reset, importWorkspace } = useLocalStore();
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const notify = useAdminToast();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  return <><AdminHeading title="Settings" description="Your workspace, storage, and data controls."/>
    <div className="admin-settings-grid"><section className="admin-panel"><div className="panel-heading"><div><p className="admin-kicker">WORKSPACE DATA</p><h2>Workspace data overview</h2><p>Products, banners, coupons, carts and orders in Firebase.</p></div><Database size={20}/></div><div className="admin-data-counts">{[{label:"Products",value:state.products.length,icon:Package},{label:"Saved orders",value:state.orders.length,icon:ShoppingBag},{label:"Coupons",value:state.coupons.length,icon:Ticket}].map(item=><div key={item.label}><item.icon size={19}/><strong>{item.value}</strong><span>{item.label}</span></div>)}</div><p className="admin-settings-description">Shared records are stored in Firebase Realtime Database; images are stored in ImageKit. Carts are private to each shopper session. Orders are confirmed after verified payment capture through Razorpay.</p></section>
    <section className="admin-panel"><div className="panel-heading"><div><p className="admin-kicker">ACCOUNT & ACCESS</p><h2>Admin session</h2></div><ShieldCheck size={20}/></div><p className="admin-settings-description">You are signed in to the protected admin workspace. Credentials and sessions are managed by the existing server-side authentication.</p><form action="/api/admin/logout" method="post"><button className="button button-outline" type="submit">Sign out of workspace</button></form></section></div>
    <section className="admin-panel"><div className="panel-heading"><div><p className="admin-kicker">MIGRATION</p><h2>Import existing workspace data</h2><p>Add this browser’s saved banner, coupons and order records to Firebase. Existing database records are preserved.</p></div></div><button className="button button-outline" disabled={!ready || busy} onClick={async()=>{setBusy(true);const result=await importWorkspace();setBusy(false);setError(result.error);if(!result.error){setMessage("Workspace data imported to Firebase.");notify("Workspace migration completed.");}}}>{busy?"Saving…":"Import browser workspace"}</button></section>
    {error && <p className="form-error" role="alert">{error}</p>}
    <section className="admin-panel admin-danger-zone"><div><p className="admin-kicker">SHOPPING BAG</p><h2>Clear this shopping bag</h2><p>Clear this shopper session’s cart and applied coupon. Shared products, banners, coupons, orders and images are preserved.</p></div><button className="button admin-danger-button" disabled={!ready || busy} onClick={()=>setConfirm(true)}><RotateCcw size={16}/>Clear bag</button></section><p role="status" className="form-success">{message}</p>
    <AdminDialog open={confirm} onClose={()=>setConfirm(false)} title="Clear this shopping bag?"><div className="admin-reset-warning"><RotateCcw size={22}/><p>This clears only the current shopper session’s cart and applied coupon in Firebase. It does not delete any products, coupons, banners, orders or ImageKit images.</p></div><div className="form-actions"><button className="button button-outline" onClick={()=>setConfirm(false)}>Keep my data</button><button className="button admin-danger-button" disabled={busy} onClick={async()=>{setBusy(true);const result=await reset();setBusy(false);setError(result.error);if(result.error)return;setConfirm(false);setMessage("Shopping bag cleared.");notify("Shopping bag cleared.");}}>Confirm clear</button></div></AdminDialog>
  </>;
}
