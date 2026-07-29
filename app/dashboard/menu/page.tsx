import { createClient } from "@/lib/supabase-server";
import ProductsClient from "./products-client";

export default async function ProductsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();
  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("shop_id", shop!.id)
    .order("display_order", { ascending: true });

  return <ProductsClient shopId={shop!.id} plan={shop!.plan} initialProducts={products ?? []} />;
}
