import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase-server";

const serviceClient = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(req: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { data: shop } = await serviceClient.from("shops").select("stripe_customer_id").eq("user_id", user.id).single();
  if (!shop?.stripe_customer_id) return NextResponse.json({ error: "No billing account yet, start a plan first." }, { status: 400 });
  const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const session = await stripe.billingPortal.sessions.create({ customer: shop.stripe_customer_id, return_url: `${origin}/dashboard/settings` });
  return NextResponse.json({ url: session.url });
}
