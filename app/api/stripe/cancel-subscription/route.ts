import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase-server";

const serviceClient = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(req: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { reason } = await req.json();
  const { data: shop } = await serviceClient.from("shops").select("id, stripe_subscription_id").eq("user_id", user.id).single();
  if (!shop?.stripe_subscription_id) return NextResponse.json({ error: "No active subscription found." }, { status: 400 });
  try {
    await stripe.subscriptions.update(shop.stripe_subscription_id, { cancel_at_period_end: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
  await serviceClient.from("cancellation_feedback").insert({ shop_id: shop.id, reason: reason || "not specified", accepted_retention_offer: false });
  return NextResponse.json({ success: true });
}
