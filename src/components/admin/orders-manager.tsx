"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { adminOrderId } from "@/lib/admin-order-link";
import { useLocalStore } from "@/components/local/local-store";
import { paymentLabel } from "@/lib/order-payment";
import "./order-payments.css";
import { fulfilmentLabel } from "@/lib/order-fulfilment";
import { OrderDetailsDialog } from "./order-details-dialog";
import { AdminHeading } from "./admin-heading";
import { formatPrice } from "@/lib/utils";
export function OrdersManager() {
  const { state, ready } = useLocalStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const requestedOrder=adminOrderId(useSearchParams().get('order'));
  const [selection,setSelection]=useState<{request:string|null;id:string|null}|null>(null);
  const selected=selection?.request===requestedOrder?selection.id:requestedOrder;
  function selectOrder(id:string|null){setSelection({request:requestedOrder,id});}
  const [message, setMessage] = useState("");
  const orders = state.orders.filter(
    (order) =>
      `${order.id} ${order.customer} ${order.customerAccount?.email??""} ${order.lines.map((line) => line.name).join(" ")}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (status === "all" || fulfilmentLabel(order) === status),
  );
  const order = state.orders.find((order) => order.id === selected);
  return (
    <>
      <AdminHeading
        title="Orders"
        description="Manage orders, payment statuses, and order history."
      />
      <div className="admin-filter-bar">
        <label>
          Order search
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Order, customer, or product"
          />
        </label>
        <label>
          Fulfilment
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">All statuses</option>
            {["Unfulfilled","Fulfilled"].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="form-success" role="status">
        {message || (selected&&!ready?'Loading order details…':`${orders.length} saved orders`)}
      </p>
      {ready&&selected&&!order&&<p className="form-error" role="alert">Order {selected} could not be found. Check the order reference or use the order search.</p>}
      <section className="admin-panel table-scroll">
        <table>
          <caption className="sr-only">Saved orders</caption>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Fulfilment</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="admin-order-id">{order.id}</td>
                <td>{order.customer}</td>
                <td>{order.createdAt.slice(0, 10)}</td>
                <td>{formatPrice(order.total)}</td>
                <td><span className="admin-payment-badge" data-payment-status={order.payment?.status??"unpaid"}>{paymentLabel(order)}</span>{order.payment?.issue&&<p className="catalogue-note">Needs review</p>}</td>
                <td><span className={`fulfilment-badge${order.status==='Delivered'?' is-fulfilled':''}`}>{fulfilmentLabel(order)}</span></td>
                <td>
                  <button
                    className="text-button"
                    onClick={() => selectOrder(order.id)}
                  >
                    View order<span className="sr-only"> {order.id}</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && (
          <p className="empty-state">No orders match your filters.</p>
        )}
      </section>
      <OrderDetailsDialog key={selected??'closed'} orderId={selected} onClose={()=>selectOrder(null)} onStatusSaved={setMessage}/>

    </>
  );
}
