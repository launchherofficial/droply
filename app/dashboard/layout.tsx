import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import DashboardShell from "@/components/dashboard-shell";
import { Shop } from "@/lib/types";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: shop } = await supabase.from("shops").select("*").eq("user_id", user.id).single();
  if (!shop) redirect("/login");

  const s = shop as Shop;

  if (s.subscription_status === "canceled") {
    return (
      <div className="min-h-screen bg-droply-cream flex items-center justify-center px-6">
        <div className="bg-white rounded-panel border border-droply-border p-8 max-w-md text-center">
          <p className="font-serif text-xl font-bold text-droply-espresso mb-2">Your Droply subscription has ended</p>
          <p className="text-droply-brown text-sm mb-6">
            Your storefront and data are still saved — resubscribe anytime to pick up right where you left off.
          </p>
          <Link href="/dashboard/settings" className="bg-droply-pink text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-droply-pinkHover inline-block">
            Resubscribe
          </Link>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell shopName={s.shop_name} userEmail={user.email ?? ""} plan={s.plan}>
      {children}
    </DashboardShell>
  );
}
