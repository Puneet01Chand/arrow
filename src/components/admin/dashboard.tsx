"use client";
import Link from "next/link";
import { useState } from "react";
import { ShoppingCart, ArrowUpRight, Package, AlertTriangle, Layers, Truck, CircleX, Info } from "lucide-react";
import { useLocalStore } from "@/components/local/local-store";
import { paidRevenue, paymentLabel } from "@/lib/order-payment";
import { fulfilmentLabel } from "@/lib/order-fulfilment";
import "./order-details.css";
import { storeOrders } from "@/lib/dashboard-analytics";
import { formatPrice } from "@/lib/utils";
import { OrderDetailsDialog } from "./order-details-dialog";
import { DashboardRevenue } from "./dashboard-revenue";
import "./order-payments.css";
import "./dashboard.css";
export function Dashboard() {
  const {state,ready,catalogueError}=useLocalStore();
  const [selected,setSelected]=useState<string|null>(null);
  const orders=storeOrders(state.orders);
  const recent=[...orders].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,5);
  const metrics=[
    {key:'products',name:'Total products',value:state.products.length,icon:Package,note:'From saved catalogue',tone:'green',wave:'M0 90 C70 90 112 88 153 82 S198 83 227 65 S289 48 320 20'},
    {key:'active',name:'Active products',value:state.products.filter(product=>product.status==='active').length,icon:Layers,note:'From saved catalogue',tone:'blue',wave:'M0 90 C71 90 121 88 154 79 S203 83 231 62 S287 36 320 20'},
    {key:'delivered',name:'Delivered orders',value:orders.filter(order=>order.status==='Delivered').length,icon:Truck,note:'Orders successfully delivered',tone:'purple',wave:'M0 90 C78 90 124 89 166 79 S213 78 239 56 S292 31 320 18'},
    {key:'cancelled',name:'Cancelled orders',value:orders.filter(order=>order.status==='Cancelled'||order.payment?.status==='cancelled').length,icon:CircleX,note:'Order or payment cancelled',tone:'red',wave:'M0 90 C82 90 133 88 170 77 S213 70 242 55 S291 33 320 20'},
  ];
  return <section className="dashboard-neon" aria-label="Store dashboard">
    <div className="dashboard-heading"><div><p className="admin-kicker">OVERVIEW · {new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'}).toUpperCase()}</p><h1>Today on court</h1><p>Orders, payments and the catalogue at a glance.</p></div></div>
    {catalogueError&&<p className="form-error" role="alert"><AlertTriangle size={16}/>{catalogueError}</p>}
    <div className="neon-metrics">{metrics.map(metric=>{const Icon=metric.icon;return <article className={`neon-metric neon-metric--${metric.tone}`} key={metric.key}>
      <div className="neon-metric-heading"><span className="neon-metric-icon"><Icon size={23}/></span><h2>{metric.name}</h2></div><strong>{ready?metric.value.toLocaleString('en-IN'):'—'}</strong><p>{metric.note}</p>
      <svg className="neon-metric-wave" viewBox="0 0 320 90" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={`metric-${metric.key}`} x1="0" y1="1" x2="1" y2="0"><stop offset="20%" stopColor="currentColor" stopOpacity="0"/><stop offset="100%" stopColor="currentColor" stopOpacity=".46"/></linearGradient>
          <radialGradient id={`metric-glow-${metric.key}`} cx="100%" cy="0%" r="85%"><stop stopColor="currentColor" stopOpacity=".5"/><stop offset="100%" stopColor="currentColor" stopOpacity="0"/></radialGradient>
          <linearGradient id={`metric-edge-${metric.key}`}><stop offset="30%" stopColor="currentColor" stopOpacity="0"/><stop offset="100%" stopColor="currentColor" stopOpacity=".95"/></linearGradient>
        </defs>
        <path d={`${metric.wave} L320 90Z`} fill={`url(#metric-${metric.key})`}/>
        <path d={`${metric.wave} L320 90Z`} fill={`url(#metric-glow-${metric.key})`}/>
        <path d={metric.wave} fill="none" stroke={`url(#metric-edge-${metric.key})`} strokeWidth=".9"/>
      </svg>
    </article>;})}</div>
    <p className="neon-revenue-note"><Info size={18}/><span>Paid revenue: {ready?formatPrice(paidRevenue(orders)):'—'} · Verified business payments only.</span></p>
    <div className="neon-overview">
      <section className="neon-panel neon-orders" aria-labelledby="recent-orders-heading"><div className="neon-orders-heading"><div className="neon-section-title"><span className="neon-section-icon"><ShoppingCart size={26}/></span><div><p className="admin-kicker">LATEST ACTIVITY</p><h2 id="recent-orders-heading">Recent orders</h2></div></div><Link href="/admin/orders" className="neon-view-all">View all <ArrowUpRight size={17}/></Link></div>
        <p className="neon-orders-caption">View your latest orders, payment statuses, and delivery updates.</p>
        <p className="neon-table-hint">Swipe across to see payment, status and order details →</p>
        <div className="neon-table-scroll" role="region" aria-label="Recent orders table" tabIndex={0}><table><caption className="sr-only">Recent orders</caption><thead><tr><th>Order</th><th>Customer</th><th>Order value</th><th>Payment</th><th>Status</th><th>Details</th></tr></thead><tbody>{recent.map(order=><tr key={order.id}><td className="admin-order-id">{order.id}</td><td>{order.customer}</td><td>{formatPrice(order.total)}</td><td><span className="admin-payment-badge" data-payment-status={order.payment?.status??'unpaid'}>{paymentLabel(order)}</span></td><td><span className={`fulfilment-badge${order.status==='Delivered'?' is-fulfilled':''}`}>{fulfilmentLabel(order)}</span></td><td><button type="button" className="neon-view-order" onClick={()=>setSelected(order.id)} aria-label={`View order ${order.id}`}>View order <ArrowUpRight size={13}/></button></td></tr>)}</tbody></table>{!recent.length&&<p className="neon-empty">{ready?'No orders yet. New orders will appear here.':'Loading orders…'}</p>}</div>
      </section>
      <DashboardRevenue orders={orders} ready={ready}/>
    </div>
    <OrderDetailsDialog key={selected??'closed'} orderId={selected} onClose={()=>setSelected(null)}/>
  </section>;
}
