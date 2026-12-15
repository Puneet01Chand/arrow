"use client";
import { useLocalStore } from "@/components/local/local-store";
import { AdminLoading, adminLoadingKind } from "./admin-loading";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Layers, ShoppingBag, Ticket, Image, Settings, ArrowUpRight, Menu, LogOut, FileText, ChevronRight, ShieldCheck } from "lucide-react";
import { AdminDialog } from "./admin-dialog";
import { AdminToastProvider } from "./admin-toast";
import "./admin-background.css";
import "./admin-court.css";
import { brand } from "@/data/brand";
import { MARK_GOLD, MARK_PATH, MARK_VIEWBOX } from "@/data/brand-mark";
const groups = [
  { title: "OVERVIEW", items: [{ name: "Dashboard", href: "/admin", icon: LayoutDashboard }] },
  { title: "COMMERCE", items: [{ name: "Products", href: "/admin/products", icon: Package }, { name: "Categories", href: "/admin/categories", icon: Layers }, { name: "Orders", href: "/admin/orders", icon: ShoppingBag }] },
  { title: "MARKETING", items: [{ name: "Banners", href: "/admin/banners", icon: Image }, { name: "Coupons", href: "/admin/coupons", icon: Ticket }] },
  { title: "CONTENT", items: [{ name: "Customer Care", href: "/admin/customer-care", icon: FileText }] },
  { title: "WORKSPACE", items: [{ name: "Settings", href: "/admin/settings", icon: Settings }] },
];
export function AdminShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const {ready}=useLocalStore();
  const loadingKind=adminLoadingKind(pathname);
  const current = groups.flatMap(group => group.items).find(item => item.href === pathname)?.name ?? "Workspace";
  const navigation = <nav aria-label="Admin navigation">{groups.map(group => <div className="admin-nav-group" key={group.title}><p>{group.title}</p>{group.items.map(item => {
    const Icon = item.icon;
    return <Link key={item.href} href={item.href} className={pathname === item.href ? "active" : ""} aria-current={pathname === item.href ? "page" : undefined} onClick={() => setOpen(false)}><Icon size={18}/><span>{item.name}</span></Link>;
  })}</div>)}</nav>;
  return <AdminToastProvider><div className={`admin-shell admin-court${pathname==='/admin'?' admin-dashboard-shell':''}`}>
    <CourtBackdrop/>
    <a className="skip-link" href="#main-content">Skip to workspace</a>
    <aside className="admin-sidebar"><div className="admin-sidebar-brand"><Link href="/admin" className="admin-wordmark" aria-label={`${brand.name} admin, dashboard`}><AdminMark/><span>{brand.name.toUpperCase()}</span></Link><span><i/>Store management</span></div>{navigation}
      <div className="admin-profile"><span className="admin-avatar">{brand.name.slice(0,2).toUpperCase()}</span><div><strong>Store administrator</strong><small>Team workspace</small></div><form action="/api/admin/logout" method="post"><button className="icon-button" type="submit" aria-label="Sign out"><LogOut size={18}/></button></form></div>
    </aside>
    <AdminDialog open={open} onClose={() => setOpen(false)} title="Navigation">{navigation}<form action="/api/admin/logout" method="post"><button className="button button-outline" type="submit"><LogOut size={16}/>Sign out</button></form></AdminDialog>
    <div className="admin-body"><header className="admin-topbar"><div className="admin-breadcrumb"><button className="icon-button admin-toggle" aria-label="Open admin navigation" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={21}/></button><span>Workspace</span><ChevronRight size={14}/><strong>{current}</strong></div><div className="admin-topbar-tools"><span className="admin-session-label"><i className="admin-live-dot" aria-hidden="true"/><ShieldCheck size={14}/>Admin access</span><Link href="/" target="_blank" rel="noopener noreferrer" className="admin-store-shortcut">View store<ArrowUpRight size={15}/></Link></div></header>
    <main id="main-content" className="admin-main">{ready?children:<AdminLoading kind={loadingKind}/>}<p className="admin-workspace-footnote">{brand.name.toUpperCase()} <span>·</span> Store management workspace</p></main></div>
  </div></AdminToastProvider>;
}
// The store's night-court light and the court drawn in perspective, as on the 404 page.
function CourtBackdrop() {
  return <div className="admin-court-backdrop" aria-hidden="true">
    <svg viewBox="0 0 610 1340" fill="none" stroke="currentColor" strokeWidth="4">
      <rect x="2" y="2" width="606" height="1336"/>
      <path d="M48 2v1336M562 2v1336M2 670h606M2 472h606M2 868h606M305 2v470M305 868v470M2 78h606M2 1262h606"/>
    </svg>
  </div>;
}
// The Aerovate "A" mark, as in the store's nav.
export function AdminMark({ size = 24 }: { size?: number }) {
  return <svg viewBox={`0 0 ${MARK_VIEWBOX.width} ${MARK_VIEWBOX.height}`} width={size} height={size} aria-hidden="true"><path d={MARK_PATH} fill={MARK_GOLD} fillRule="evenodd"/></svg>;
}
