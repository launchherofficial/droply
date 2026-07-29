"use client";

import { useState, useMemo } from "react";
import { createClient } from "@/lib/supabase-browser";
import { Order, OrderItem, FulfillmentStatus, formatCents } from "@/lib/types";
import Badge from "@/components/badge";
import Card from "@/components/card";

type OrderWithItems = Order & {
  order_items: OrderItem[];
  drops: { name: string; pickup_date: string | null; pickup_start_time: string | null; pickup_end_time: string | null } | null;
};

const FULFILLMENT_LABELS: Record<FulfillmentStatus, string> = {
  pending: "Pending", in_progress: "In progress", ready: "Ready", completed: "Completed", cancelled: "Cancelled",
};
const NEXT_STATUS: Partial<Record<FulfillmentStatus, FulfillmentStatus>> = {
  pending: "in_progress", in_progress: "ready", ready: "completed",
};

export default function OrdersClient({ initialOrders }: { initialOrders: OrderWithItems[] }) {
  const supabase = createClient();
  const [orders, setOrders] = useState(initialOrders);
  const [selected, setSelected] = useState<OrderWithItems | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<"all" | "paid" | "unpaid">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | FulfillmentStatus>("all");

  // ---- Summary metrics — real values, zero is a valid state ----
  const summary = useMemo(() => {
    const active = orders.filter((o) => o.fulfillment_status !== "cancelled");
    return {
      total: orders.length,
      paid: orders.filter((o) => o.payment_status === "paid").length,
      awaitingPayment: orders.filter((o) => o.payment_status === "unpaid").length,
      ready: orders.filter((o) => o.fulfillment_status === "ready").length,
      completed: orders.filter((o) => o.fulfillment_status === "completed").length,
      value: active.reduce((sum, o) => sum + o.total_cents, 0),
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (paymentFilter !== "all" && o.payment_status !== paymentFilter) return false;
      if (statusFilter !== "all" && o.fulfillment_status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matches =
          o.customer_name.toLowerCase().includes(q) ||
          o.customer_email.toLowerCase().includes(q) ||
          (o.customer_phone ?? "").toLowerCase().includes(q) ||
          o.order_items.some((i) => i.product_name.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [orders, search, paymentFilter, statusFilter]);

  async function togglePayment(order: OrderWithItems) {
    const next = order.payment_status === "unpaid" ? "paid" : "unpaid";
    setUpdating(order.id);
    const { error } = await supabase.from("orders").update({ payment_status: next }).eq("id", order.id);
    if (!error) {
      setOrders((os) => os.map((o) => (o.id === order.id ? { ...o, payment_status: next } : o)));
      if (selected?.id === order.id) setSelected({ ...selected, payment_status: next });
    }
    setUpdating(null);
  }

  async function advanceFulfillment(order: OrderWithItems) {
    const next = NEXT_STATUS[order.fulfillment_status];
    if (!next) return;
    setUpdating(order.id);
    const { error } = await supabase.from("orders").update({ fulfillment_status: next }).eq("id", order.id);
    if (!error) {
      setOrders((os) => os.map((o) => (o.id === order.id ? { ...o, fulfillment_status: next } : o)));
      if (selected?.id === order.id) setSelected({ ...selected, fulfillment_status: next });
      fetch("/api/send-confirmation", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, newStatus: next }),
      }).catch(() => {});
    }
    setUpdating(null);
  }

  async function cancelOrder(order: OrderWithItems) {
    if (!confirm("Cancel this order?")) return;
    setUpdating(order.id);
    const { error } = await supabase.from("orders").update({ fulfillment_status: "cancelled" }).eq("id", order.id);
    if (!error) {
      setOrders((os) => os.map((o) => (o.id === order.id ? { ...o, fulfillment_status: "cancelled" as FulfillmentStatus } : o)));
      setSelected(null);
    }
    setUpdating(null);
  }

  const hasActiveFilters = search.trim() !== "" || paymentFilter !== "all" || statusFilter !== "all";

  return (
    <div className="flex gap-6">
      <div className="flex-1 min-w-0">
        <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-1">Orders</h1>
        <p className="text-droply-brown text-sm mb-6">Every order placed through your storefront, in one place.</p>

        {/* SUMMARY — real values, always shown */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <Card><p className="text-droply-muted text-xs uppercase font-semibold">Total</p><p className="text-xl font-bold text-droply-espresso font-serif">{summary.total}</p></Card>
          <Card><p className="text-droply-muted text-xs uppercase font-semibold">Paid</p><p className="text-xl font-bold text-droply-espresso font-serif">{summary.paid}</p></Card>
          <Card><p className="text-droply-muted text-xs uppercase font-semibold">Awaiting payment</p><p className="text-xl font-bold text-droply-espresso font-serif">{summary.awaitingPayment}</p></Card>
          <Card><p className="text-droply-muted text-xs uppercase font-semibold">Ready</p><p className="text-xl font-bold text-droply-espresso font-serif">{summary.ready}</p></Card>
          <Card><p className="text-droply-muted text-xs uppercase font-semibold">Completed</p><p className="text-xl font-bold text-droply-espresso font-serif">{summary.completed}</p></Card>
          <Card><p className="text-droply-muted text-xs uppercase font-semibold">Order value</p><p className="text-xl font-bold text-droply-espresso font-serif">{formatCents(summary.value)}</p></Card>
        </div>

        {/* FILTERS + SEARCH — always visible */}
        <div className="flex flex-wrap gap-2 mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, email, phone, or product..."
            className="flex-1 min-w-[220px] border border-droply-border rounded-xl px-3 py-2 text-sm"
          />
          <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value as any)} className="border border-droply-border rounded-xl px-3 py-2 text-sm">
            <option value="all">All payment</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="border border-droply-border rounded-xl px-3 py-2 text-sm">
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In progress</option>
            <option value="ready">Ready</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* TABLE — real headers always shown, even at zero */}
        <div className="bg-white rounded-panel border border-droply-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-droply-cream text-droply-muted text-left">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Fulfillment</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-droply-muted">
                    {orders.length === 0
                      ? "No orders yet. Orders will appear here as customers check out through your storefront."
                      : hasActiveFilters
                      ? "No orders match your filters. Try clearing search or filters."
                      : "No orders yet."}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} onClick={() => setSelected(order)} className="border-t border-droply-border cursor-pointer hover:bg-droply-cream/50">
                    <td className="px-4 py-3 font-medium text-droply-espresso">{order.customer_name}</td>
                    <td className="px-4 py-3 text-droply-brown">{order.order_items.length} item(s)</td>
                    <td className="px-4 py-3 text-droply-espresso">{formatCents(order.total_cents)}</td>
                    <td className="px-4 py-3 text-droply-brown capitalize">{order.fulfillment_type}</td>
                    <td className="px-4 py-3"><Badge variant={order.payment_status === "paid" ? "success" : "warning"}>{order.payment_status === "paid" ? "Paid" : "Unpaid"}</Badge></td>
                    <td className="px-4 py-3 text-droply-brown capitalize">{order.selected_payment_method ?? "—"}</td>
                    <td className="px-4 py-3"><Badge variant={order.fulfillment_status === "cancelled" ? "neutral" : "pink"}>{FULFILLMENT_LABELS[order.fulfillment_status]}</Badge></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="w-80 shrink-0 bg-white rounded-panel border border-droply-border p-5 h-fit">
          <div className="flex justify-between items-start mb-3">
            <p className="font-semibold text-droply-espresso">{selected.customer_name}</p>
            <button onClick={() => setSelected(null)} className="text-droply-muted text-sm">✕</button>
          </div>
          <p className="text-droply-muted text-xs mb-3">{selected.customer_email}{selected.customer_phone ? ` · ${selected.customer_phone}` : ""}</p>

          <div className="bg-droply-lightPink rounded-xl px-3 py-2 mb-3">
            <p className="text-xs font-semibold text-droply-espresso capitalize">{selected.fulfillment_type} reminder</p>
            {selected.fulfillment_type === "delivery" ? (
              <p className="text-xs text-droply-espresso">{selected.delivery_address}</p>
            ) : (
              <p className="text-xs text-droply-espresso">
                {selected.drops?.pickup_date ?? ""} · {selected.pickup_time || `${selected.drops?.pickup_start_time ?? ""}–${selected.drops?.pickup_end_time ?? ""}`}
              </p>
            )}
          </div>

          <ul className="text-sm text-droply-espresso space-y-1 border-b border-droply-border pb-3 mb-3">
            {selected.order_items.map((item) => (
              <li key={item.id} className="flex justify-between"><span>{item.quantity}x {item.product_name}</span><span>{formatCents(item.unit_price_cents * item.quantity)}</span></li>
            ))}
            <li className="flex justify-between font-semibold pt-1"><span>Total</span><span>{formatCents(selected.total_cents)}</span></li>
          </ul>
          {selected.notes && <p className="text-xs text-droply-brown mb-2">Notes: {selected.notes}</p>}
          {selected.allergen_notes && <p className="text-xs text-droply-brown mb-3">Allergens: {selected.allergen_notes}</p>}

          <div className="flex flex-col gap-2">
            <button onClick={() => togglePayment(selected)} disabled={updating === selected.id} className="text-sm font-medium border border-droply-border rounded-xl px-4 py-2 disabled:opacity-50">
              Mark as {selected.payment_status === "unpaid" ? "paid" : "unpaid"}
            </button>
            {NEXT_STATUS[selected.fulfillment_status] && (
              <button onClick={() => advanceFulfillment(selected)} disabled={updating === selected.id} className="bg-droply-pink text-white text-sm font-semibold rounded-xl px-4 py-2 disabled:opacity-50">
                Mark as {FULFILLMENT_LABELS[NEXT_STATUS[selected.fulfillment_status]!]}
              </button>
            )}
            {selected.fulfillment_status !== "cancelled" && selected.fulfillment_status !== "completed" && (
              <button onClick={() => cancelOrder(selected)} disabled={updating === selected.id} className="text-sm text-red-500 font-medium">Cancel order</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
