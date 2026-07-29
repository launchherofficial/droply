import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import StorefrontClient from "./storefront-client";

export default async function ShopPage({ params }: { params: { slug: string } }) {
  const supabase = createClient();
  const { data: shop } = await supabase.from("shops").select("*").eq("slug", params.slug).single();
  if (!shop) notFound();

  const { data: { user } } = await supabase.auth.getUser();
  const isOwnerPreviewing = user?.id === shop.user_id;

  if (!shop.is_published && !isOwnerPreviewing) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6 bg-droply-cream">
        <div className="bg-white rounded-panel border border-droply-border p-8 max-w-md text-center">
          <p className="font-serif text-xl font-bold text-droply-espresso mb-2">{shop.shop_name} is getting ready</p>
          <p className="text-droply-brown text-sm">This storefront isn't live yet. Check back soon!</p>
        </div>
      </main>
    );
  }

  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("shop_id", shop.id)
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  const boxProductIds = (products ?? []).filter((p) => p.is_box).map((p) => p.id);
  let boxOptionsByProduct: Record<string, any[]> = {};
  if (boxProductIds.length > 0) {
    const { data: boxOptions } = await supabase
      .from("box_options")
      .select("*, products!box_options_included_product_id_fkey(name, price_cents, quantity_limit, quantity_sold)")
      .in("box_product_id", boxProductIds);
    for (const opt of boxOptions ?? []) {
      if (!boxOptionsByProduct[opt.box_product_id]) boxOptionsByProduct[opt.box_product_id] = [];
      boxOptionsByProduct[opt.box_product_id].push(opt);
    }
  }

  const { data: openDrop } = await supabase
    .from("drops")
    .select("*, pickup_slots(*)")
    .eq("shop_id", shop.id)
    .eq("status", "open")
    .order("pickup_date", { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: closedDrop } = await supabase
    .from("drops")
    .select("*")
    .eq("shop_id", shop.id)
    .eq("status", "closed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let upcomingDrop = null;
  if (shop.plan === "growth" && !openDrop) {
    const { data } = await supabase
      .from("drops")
      .select("*")
      .eq("shop_id", shop.id)
      .eq("status", "draft")
      .not("preorder_opens_at", "is", null)
      .gt("preorder_opens_at", new Date().toISOString())
      .order("preorder_opens_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    upcomingDrop = data;
  }

  return (
    <StorefrontClient
      shop={shop}
      products={products ?? []}
      boxOptionsByProduct={boxOptionsByProduct}
      openDrop={openDrop ?? null}
      closedDrop={!openDrop ? closedDrop ?? null : null}
      upcomingDrop={upcomingDrop}
      isPreview={isOwnerPreviewing && !shop.is_published}
    />
  );
}
