import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import Card from "@/components/card";
import GrowthGate from "@/components/growth-gate";
import { formatCents } from "@/lib/types";

export default async function AnalyticsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();

  if (shop!.plan !== "growth") {
    return (
      <div>
        <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-6">Analytics</h1>
        <GrowthGate feature="Analytics" description="Track total sales, orders, average order value, and best sellers." />
      </div>
    );
  }

  const { data: orders } = await supabase.from("orders").select("*, order_items(*)").eq("shop_id", shop!.id).neq("fulfillment_status", "cancelled");
  const allOrders = orders ?? [];
  const totalSales = allOrders.reduce((s, o) => s + o.total_cents, 0);
  const avgOrderValue = allOrders.length > 0 ? Math.round(totalSales / allOrders.length) : 0;
  const unpaidAmount = allOrders.filter((o) => o.payment_status === "unpaid").reduce((s, o) => s + o.total_cents, 0);
  const emailCounts = new Map<string, number>();
  for (const o of allOrders) emailCounts.set(o.customer_email, (emailCounts.get(o.customer_email) ?? 0) + 1);
  const repeatCustomers = Array.from(emailCounts.values()).filter((c) => c > 1).length;
  const productQty = new Map<string, number>();
  for (const o of allOrders) for (const item of o.order_items ?? []) productQty.set(item.product_name, (productQty.get(item.product_name) ?? 0) + item.quantity);
  const bestSeller = Array.from(productQty.entries()).sort((a, b) => b[1] - a[1])[0];

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-6">Analytics</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card><p className="text-droply-muted text-sm">Total sales tracked</p><p className="text-2xl font-bold text-droply-espresso">{formatCents(totalSales)}</p></Card>
        <Card><p className="text-droply-muted text-sm">Total orders</p><p className="text-2xl font-bold text-droply-espresso">{allOrders.length}</p></Card>
        <Card><p className="text-droply-muted text-sm">Average order value</p><p className="text-2xl font-bold text-droply-espresso">{formatCents(avgOrderValue)}</p></Card>
        <Card><p className="text-droply-muted text-sm">Best-selling product</p><p className="text-lg font-bold text-droply-espresso">{bestSeller ? bestSeller[0] : "—"}</p></Card>
        <Card><p className="text-droply-muted text-sm">Repeat customers</p><p className="text-2xl font-bold text-droply-espresso">{repeatCustomers}</p></Card>
        <Card><p className="text-droply-muted text-sm">Unpaid amount</p><p className="text-2xl font-bold text-droply-espresso">{formatCents(unpaidAmount)}</p></Card>
      </div>
    </div>
  );
}
