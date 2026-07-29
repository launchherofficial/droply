import { createClient } from "@/lib/supabase-server";
import CustomersClient from "./customers-client";

export default async function CustomersPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();
  const { data: orders } = await supabase.from("orders").select("*").eq("shop_id", shop!.id).order("created_at", { ascending: false });

  const customerMap = new Map<string, { name: string; email: string; phone: string | null; orderCount: number; totalSpent: number; lastOrder: string; firstOrder: string; notes: string[] }>();
  for (const order of orders ?? []) {
    const existing = customerMap.get(order.customer_email);
    if (existing) {
      existing.orderCount += 1;
      existing.totalSpent += order.total_cents;
      existing.firstOrder = order.created_at; // orders are newest-first, so last iterated = earliest
      if (order.notes) existing.notes.push(order.notes);
    } else {
      customerMap.set(order.customer_email, {
        name: order.customer_name, email: order.customer_email, phone: order.customer_phone,
        orderCount: 1, totalSpent: order.total_cents, lastOrder: order.created_at, firstOrder: order.created_at,
        notes: order.notes ? [order.notes] : [],
      });
    }
  }
  const customers = Array.from(customerMap.values()).sort((a, b) => b.totalSpent - a.totalSpent);

  return <CustomersClient customers={customers} />;
}
