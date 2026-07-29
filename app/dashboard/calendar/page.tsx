import { createClient } from "@/lib/supabase-server";
import GrowthGate from "@/components/growth-gate";
import CalendarClient from "./calendar-client";

export default async function CalendarPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();

  if (shop!.plan !== "growth") {
    return (
      <div>
        <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-6">Calendar</h1>
        <GrowthGate feature="Calendar" description="See every drop opening, closing, pickup date, and custom order due date on one real calendar." />
      </div>
    );
  }

  const { data: drops } = await supabase.from("drops").select("*").eq("shop_id", shop!.id);
  const { data: inquiries } = await supabase.from("inquiries").select("id, customer_name, event_date").eq("shop_id", shop!.id).not("event_date", "is", null);

  type CalEvent = { date: string; label: string; type: "open" | "close" | "pickup" | "custom" };
  const events: CalEvent[] = [];
  for (const d of drops ?? []) {
    if (d.preorder_opens_at) events.push({ date: d.preorder_opens_at.slice(0, 10), label: `${d.name} opens`, type: "open" });
    if (d.preorder_closes_at) events.push({ date: d.preorder_closes_at.slice(0, 10), label: `${d.name} closes`, type: "close" });
    if (d.pickup_date) events.push({ date: d.pickup_date, label: `${d.name} pickup`, type: "pickup" });
  }
  for (const i of inquiries ?? []) {
    if (i.event_date) events.push({ date: i.event_date, label: `${i.customer_name} — custom order due`, type: "custom" });
  }

  return <CalendarClient events={events} />;
}
