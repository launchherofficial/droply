import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";
import Stripe from "stripe";

const serviceClient = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

function mapStatus(s: Stripe.Subscription.Status): string {
  switch (s) {
    case "trialing": return "trialing";
    case "active": return "active";
    case "past_due": case "unpaid": case "incomplete": return "past_due";
    case "canceled": case "incomplete_expired": return "canceled";
    default: return "active";
  }
}

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err: any) {
    return NextResponse.json({ error: `Webhook signature verification failed: ${err.message}` }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const shopId = session.metadata?.shop_id;
      const plan = session.metadata?.plan;
      if (shopId) {
        await serviceClient.from("shops").update({ stripe_customer_id: session.customer as string, stripe_subscription_id: session.subscription as string, plan: plan || undefined }).eq("id", shopId);
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      const shopId = subscription.metadata?.shop_id;
      if (shopId) await serviceClient.from("shops").update({ subscription_status: mapStatus(subscription.status) }).eq("id", shopId);
      break;
    }
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const shopId = subscription.metadata?.shop_id;
      if (shopId) await serviceClient.from("shops").update({ subscription_status: "canceled", canceled_at: new Date().toISOString() }).eq("id", shopId);
      break;
    }
  }
  return NextResponse.json({ received: true });
}
