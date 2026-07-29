import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { stripe, STRIPE_PRICE_IDS } from "@/lib/stripe";
import { createClient } from "@/lib/supabase-server";

const serviceClient = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(req: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { plan } = await req.json();
  if (plan !== "starter" && plan !== "growth") return NextResponse.json({ error: "Invalid plan" }, { status: 400 });

  const priceId = STRIPE_PRICE_IDS[plan as "starter" | "growth"];
  if (!priceId) {
    return NextResponse.json({ error: "Stripe price not configured. Set STRIPE_STARTER_PRICE_ID / STRIPE_GROWTH_PRICE_ID." }, { status: 500 });
  }

  const { data: shop } = await serviceClient.from("shops").select("*").eq("user_id", user.id).single();
  if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });

  const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: shop.stripe_customer_id ? undefined : user.email,
    customer: shop.stripe_customer_id || undefined,
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: { trial_period_days: 2, metadata: { user_id: user.id, shop_id: shop.id, plan } },
    metadata: { user_id: user.id, shop_id: shop.id, plan },
    success_url: `${origin}/dashboard?checkout=success`,
    cancel_url: `${origin}/dashboard/settings?checkout=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
