import { createClient } from "@/lib/supabase-server";
import ScheduleClient from "./schedule-client";
import GrowthGate from "@/components/growth-gate";

export default async function SchedulePage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();

  if (shop!.plan !== "growth") {
    return (
      <div>
        <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-6">Schedule</h1>
        <GrowthGate feature="Schedule" description="Run multiple drops at once, with pickup slots your customers can choose from. Starter includes one simple preorder drop, managed from your Storefront tab." />
      </div>
    );
  }

  const { data: drops } = await supabase.from("drops").select("*, pickup_slots(*)").eq("shop_id", shop!.id).order("created_at", { ascending: false });
  return <ScheduleClient shopId={shop!.id} initialDrops={drops ?? []} />;
}
