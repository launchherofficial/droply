import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import Card from "@/components/card";
import Badge from "@/components/badge";
import CopyLinkButton from "@/components/copy-link-button";
import { formatCents } from "@/lib/types";
import { ShoppingBag, DollarSign, AlertCircle, Package, Circle, CheckCircle2 } from "lucide-react";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();
  const shopId = shop!.id;

  // ---- Data needed for the setup checklist (real fields, no stored percentage) ----
  const { count: productCount } = await supabase.from("products").select("*", { count: "exact", head: true }).eq("shop_id", shopId);
  const { data: anyDrop } = await supabase.from("drops").select("id, status").eq("shop_id", shopId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const hasPaymentMethod = !!(shop!.etransfer_email || shop!.venmo_handle || shop!.cashapp_handle || shop!.paypal_handle || shop!.other_payment_notes);
  const hasPickupInfo = !!shop!.pickup_address || shop!.offers_delivery;

  const checklist = [
    { label: "Add your bakery logo", done: !!shop!.logo_url, href: "/dashboard/store" },
    { label: "Add your first product", done: (productCount ?? 0) > 0, href: "/dashboard/menu" },
    { label: "Set up a payment method", done: hasPaymentMethod, href: "/dashboard/store" },
    { label: "Add pickup or delivery details", done: hasPickupInfo, href: "/dashboard/store" },
    { label: "Create your first drop", done: !!anyDrop, href: "/dashboard/preorders" },
    { label: "Publish your storefront", done: shop!.is_published, href: "/dashboard/store" },
  ];
  const setupComplete = checklist.every((c) => c.done);

  // ---- Summary metrics (real, always shown even at zero) ----
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: recentOrdersRaw } = await supabase.from("orders").select("*").eq("shop_id", shopId).gte("created_at", weekAgo);
  const orders = recentOrdersRaw ?? [];
  const revenueTracked = orders.filter((o) => o.fulfillment_status !== "cancelled").reduce((sum, o) => sum + o.total_cents, 0);
  const unpaidOrders = orders.filter((o) => o.payment_status === "unpaid");

  // ---- Current drop state ----
  const { data: currentDrop } = await supabase
    .from("drops")
    .select("*")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // ---- Attention required ----
  const attentionItems: { text: string; href: string }[] = [];
  if (unpaidOrders.length > 0) attentionItems.push({ text: `${unpaidOrders.length} unpaid order${unpaidOrders.length === 1 ? "" : "s"} this week`, href: "/dashboard/payments" });
  const { data: lowStockProducts } = await supabase.from("products").select("name, quantity_limit, quantity_sold").eq("shop_id", shopId).eq("is_active", true).not("quantity_limit", "is", null);
  const lowStock = (lowStockProducts ?? []).filter((p) => p.quantity_limit! - p.quantity_sold <= 2 && p.quantity_limit! - p.quantity_sold > 0);
  if (lowStock.length > 0) attentionItems.push({ text: `${lowStock.length} product${lowStock.length === 1 ? "" : "s"} running low on stock`, href: "/dashboard/menu" });
  const { count: newInquiries } = await supabase.from("inquiries").select("*", { count: "exact", head: true }).eq("shop_id", shopId).eq("status", "new");
  if ((newInquiries ?? 0) > 0) attentionItems.push({ text: `${newInquiries} new custom inquir${newInquiries === 1 ? "y" : "ies"} to respond to`, href: "/dashboard/custom-orders" });

  // ---- Recent orders table (real headers always shown) ----
  const { data: recentFive } = await supabase
    .from("orders")
    .select("*")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(5);

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  const primaryAction = !setupComplete
    ? { label: "Finish setup", href: "/dashboard/store" }
    : !currentDrop
    ? { label: "Create your first drop", href: "/dashboard/preorders" }
    : unpaidOrders.length > 0
    ? { label: "Review unpaid orders", href: "/dashboard/payments" }
    : { label: "View storefront", href: `/shop/${shop!.slug}` };

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-droply-espresso">Welcome back, {shop!.shop_name}!</h1>
          <p className="text-droply-brown text-sm mt-1">
            {today} · <Badge variant={shop!.is_published ? "success" : "warning"}>{shop!.is_published ? "Storefront live" : "Storefront in draft"}</Badge>
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/shop/${shop!.slug}`} target="_blank" className="text-sm border border-droply-border text-droply-espresso px-4 py-2 rounded-xl font-medium hover:bg-droply-cream">
            View storefront
          </Link>
          <Link href={primaryAction.href} className="text-sm bg-droply-pink text-white px-4 py-2 rounded-xl font-semibold hover:bg-droply-pinkHover">
            {primaryAction.label}
          </Link>
        </div>
      </div>

      {/* SETUP CHECKLIST — only shown until complete */}
      {!setupComplete && (
        <Card>
          <p className="font-semibold text-droply-espresso mb-3">Get your storefront ready</p>
          <div className="space-y-2">
            {checklist.map((item) => (
              <Link key={item.label} href={item.href} className="flex items-center gap-2 text-sm hover:underline">
                {item.done ? <CheckCircle2 size={16} className="text-droply-success shrink-0" /> : <Circle size={16} className="text-droply-muted shrink-0" />}
                <span className={item.done ? "text-droply-muted line-through" : "text-droply-espresso"}>{item.label}</span>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* SUMMARY METRICS — real values, always shown, zero is a valid state */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-droply-lightPink flex items-center justify-center shrink-0"><ShoppingBag size={18} className="text-droply-pink" /></div>
          <div><p className="text-droply-muted text-xs uppercase tracking-wide font-semibold">Orders this week</p><p className="text-2xl font-bold text-droply-espresso font-serif">{orders.length}</p></div>
        </Card>
        <Card className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-droply-successBg flex items-center justify-center shrink-0"><DollarSign size={18} className="text-droply-success" /></div>
          <div><p className="text-droply-muted text-xs uppercase tracking-wide font-semibold">Revenue tracked</p><p className="text-2xl font-bold text-droply-espresso font-serif">{formatCents(revenueTracked)}</p></div>
        </Card>
        <Card className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-droply-warningBg flex items-center justify-center shrink-0"><AlertCircle size={18} className="text-droply-warning" /></div>
          <div><p className="text-droply-muted text-xs uppercase tracking-wide font-semibold">Unpaid orders</p><p className="text-2xl font-bold text-droply-espresso font-serif">{unpaidOrders.length}</p></div>
        </Card>
        <Card className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-droply-lightPink flex items-center justify-center shrink-0"><Package size={18} className="text-droply-pink" /></div>
          <div><p className="text-droply-muted text-xs uppercase tracking-wide font-semibold">Products active</p><p className="text-2xl font-bold text-droply-espresso font-serif">{productCount ?? 0}</p></div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* CURRENT DROP */}
        <Card>
          <p className="font-semibold text-droply-espresso mb-2">Current drop</p>
          {currentDrop ? (
            <>
              <div className="flex items-center gap-2 mb-2">
                <p className="text-droply-espresso font-medium">{currentDrop.name}</p>
                <Badge variant={currentDrop.status === "open" ? "success" : currentDrop.status === "closed" ? "neutral" : "warning"}>{currentDrop.status}</Badge>
              </div>
              <p className="text-droply-muted text-sm mb-3">
                {currentDrop.pickup_date ? `Pickup ${currentDrop.pickup_date}` : "No pickup date set"}
                {currentDrop.pickup_start_time ? ` · ${currentDrop.pickup_start_time}–${currentDrop.pickup_end_time}` : ""}
              </p>
              <Link href="/dashboard/preorders" className="text-droply-pink text-sm font-medium hover:underline">Manage drop →</Link>
            </>
          ) : (
            <>
              <p className="text-droply-muted text-sm mb-3">No drop created yet. A drop is a limited ordering window customers can preorder from.</p>
              <Link href="/dashboard/preorders" className="text-droply-pink text-sm font-medium hover:underline">Create your first drop →</Link>
            </>
          )}
        </Card>

        {/* ATTENTION REQUIRED */}
        <Card>
          <p className="font-semibold text-droply-espresso mb-2">Needs attention</p>
          {attentionItems.length === 0 ? (
            <p className="text-droply-muted text-sm">No urgent tasks yet. Once customers begin ordering, unpaid orders, stock alerts, and pickup tasks will appear here.</p>
          ) : (
            <div className="space-y-1.5">
              {attentionItems.map((item) => (
                <Link key={item.text} href={item.href} className="flex items-center gap-2 text-sm text-droply-espresso hover:underline">
                  <span className="w-1.5 h-1.5 rounded-full bg-droply-warning shrink-0" />
                  {item.text}
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* RECENT ORDERS — real table structure, real empty state */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <p className="font-semibold text-droply-espresso">Recent orders</p>
          <Link href="/dashboard/orders" className="text-droply-pink text-sm font-medium hover:underline">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-droply-muted text-left border-b border-droply-border">
              <tr>
                <th className="py-2 pr-4 font-medium">Customer</th>
                <th className="py-2 pr-4 font-medium">Total</th>
                <th className="py-2 pr-4 font-medium">Payment</th>
                <th className="py-2 pr-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {(recentFive ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-droply-muted">
                    No orders yet. Orders will appear here as customers check out through your storefront.
                    {shop!.is_published && (
                      <div className="mt-2">
                        <CopyLinkButton slug={shop!.slug} />
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                (recentFive ?? []).map((o) => (
                  <tr key={o.id} className="border-b border-droply-border last:border-0">
                    <td className="py-2.5 pr-4 text-droply-espresso font-medium">{o.customer_name}</td>
                    <td className="py-2.5 pr-4 text-droply-espresso">{formatCents(o.total_cents)}</td>
                    <td className="py-2.5 pr-4"><Badge variant={o.payment_status === "paid" ? "success" : "warning"}>{o.payment_status === "paid" ? "Paid" : "Unpaid"}</Badge></td>
                    <td className="py-2.5 pr-4"><Badge variant={o.fulfillment_status === "cancelled" ? "neutral" : "pink"}>{o.fulfillment_status}</Badge></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
