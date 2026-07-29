import { createClient } from "@/lib/supabase-server";
import OrdersClient from "./orders-client";

export default async function OrdersPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();
  const { data: orders } = await supabase
    .from("orders")
    .select("*, order_items(*), drops(name, pickup_date, pickup_start_time, pickup_end_time)")
    .eq("shop_id", shop!.id)
    .order("created_at", { ascending: false });
  return <OrdersClient initialOrders={orders ?? []} />;
}
