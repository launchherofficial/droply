import { createClient } from "@/lib/supabase-server";
import StorefrontClient from "./storefront-client";
import StarterDropToggle from "./starter-drop-toggle";

export default async function StorefrontPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();

  let activeDrop = null;
  if (shop!.plan === "starter") {
    const { data: drop } = await supabase
      .from("drops")
      .select("*")
      .eq("shop_id", shop!.id)
      .eq("uses_multiple_slots", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    activeDrop = drop;
  }

  return (
    <div>
      {shop!.plan === "starter" && <StarterDropToggle shopId={shop!.id} initialDrop={activeDrop} />}
      <StorefrontClient shop={shop!} />
    </div>
  );
}
