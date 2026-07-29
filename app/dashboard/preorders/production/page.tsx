import { createClient } from "@/lib/supabase-server";
import Card from "@/components/card";
import EmptyState from "@/components/empty-state";
import GrowthGate from "@/components/growth-gate";

const TASKS = ["Make dough", "Bake", "Decorate", "Pack", "Ready for pickup"];
const DAY_COLORS = ["#FFE6EC", "#D9E8F5", "#DDF0E0", "#F5E6C8", "#E6DCF5"];

export default async function PrepPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();

  if (shop!.plan !== "growth") {
    return (
      <div>
        <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-6">Prep</h1>
        <GrowthGate feature="Prep" description="See a color-coded calendar of exactly what needs to be baked and when, across all your active drops." />
      </div>
    );
  }

  const { data: activeOrders } = await supabase
    .from("orders")
    .select("*, order_items(*), drops(pickup_date, name)")
    .eq("shop_id", shop!.id)
    .in("fulfillment_status", ["pending", "in_progress", "ready"]);

  const totals = new Map<string, number>();
  const byDate = new Map<string, Set<string>>();
  for (const order of activeOrders ?? []) {
    for (const item of order.order_items ?? []) {
      totals.set(item.product_name, (totals.get(item.product_name) ?? 0) + item.quantity);
    }
    const date = (order as any).drops?.pickup_date ?? "Unscheduled";
    const name = (order as any).drops?.name ?? "General orders";
    if (!byDate.has(date)) byDate.set(date, new Set());
    byDate.get(date)!.add(name);
  }
  const items = Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
  const dates = Array.from(byDate.entries());

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-1">Prep</h1>
      <p className="text-droply-brown mb-6">See what needs to be baked and when.</p>
      {items.length === 0 ? (
        <EmptyState title="No prep plan yet" description="Once you have orders, Droply will help turn them into a prep plan." />
      ) : (
        <div className="space-y-6">
          <Card>
            <p className="font-semibold text-droply-espresso mb-3">Bake calendar</p>
            <div className="flex flex-wrap gap-3">
              {dates.map(([date, dropsSet], i) => (
                <div key={date} style={{ background: DAY_COLORS[i % DAY_COLORS.length] }} className="rounded-xl px-4 py-3 min-w-[120px]">
                  <p className="text-xs font-semibold text-droply-espresso">{date}</p>
                  <p className="text-xs text-droply-brown">{Array.from(dropsSet).join(", ")}</p>
                </div>
              ))}
            </div>
          </Card>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {items.map(([name, qty]) => (
              <Card key={name}>
                <p className="font-semibold text-droply-espresso mb-1">{name}</p>
                <p className="text-droply-muted text-sm mb-3">{qty} total ordered</p>
                <div className="space-y-1.5">
                  {TASKS.map((task) => (
                    <label key={task} className="flex items-center gap-2 text-sm text-droply-espresso">
                      <input type="checkbox" className="rounded" />
                      {task}
                    </label>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
