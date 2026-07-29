import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2024-06-20"
});

export const STRIPE_PRICE_IDS: Record<"starter" | "growth", string> = {
  starter: process.env.STRIPE_STARTER_PRICE_ID || "",
  growth: process.env.STRIPE_GROWTH_PRICE_ID || ""
};
