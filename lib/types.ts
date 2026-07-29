export type Plan = "starter" | "growth";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled";
export type DropStatus = "draft" | "open" | "closed";
export type PaymentStatus = "unpaid" | "paid";
export type FulfillmentStatus = "pending" | "in_progress" | "ready" | "completed" | "cancelled";
export type FulfillmentType = "pickup" | "delivery";
export type PaymentMethodChoice = "cash" | "etransfer" | "venmo" | "cashapp" | "paypal";
export type InquiryStatus = "new" | "quoted" | "deposit_requested" | "confirmed" | "closed";

export type FaqItem = { id: string; question: string; answer: string };

export type Shop = {
  id: string;
  user_id: string;
  shop_name: string;
  slug: string;
  logo_url: string | null;
  profile_image_url: string | null;
  hero_headline: string;
  hero_subheadline: string;
  button_text: string;
  secondary_button_enabled: boolean;
  secondary_button_text: string;
  primary_color: string;
  font_heading: string;
  font_body: string;
  pickup_day: string | null;
  pickup_window_start: string | null;
  pickup_window_end: string | null;
  pickup_address: string | null;
  pickup_instructions: string | null;
  parking_note: string | null;
  allow_pickup_time_choice: boolean;
  offers_pickup: boolean;
  offers_delivery: boolean;
  delivery_notes: string | null;
  delivery_fee_cents: number;
  etransfer_email: string | null;
  venmo_handle: string | null;
  cashapp_handle: string | null;
  paypal_handle: string | null;
  other_payment_notes: string | null;
  faqs: FaqItem[];
  confirmation_email_subject: string;
  confirmation_email_message: string;
  closed_message: string;
  is_published: boolean;
  plan: Plan;
  subscription_status: SubscriptionStatus;
  trial_ends_at: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  canceled_at: string | null;
};

export type Product = {
  id: string;
  shop_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  image_url: string | null;
  category: string | null;
  quantity_limit: number | null;
  quantity_sold: number;
  is_active: boolean;
  display_order: number;
  is_box: boolean;
  box_slot_count: number | null;
  is_inquiry: boolean;
};

export type BoxOption = {
  id: string;
  box_product_id: string;
  included_product_id: string;
  max_quantity: number;
};

export type PickupSlot = {
  id: string;
  drop_id: string;
  pickup_date: string | null;
  start_time: string | null;
  end_time: string | null;
  max_orders: number | null;
  order_count: number;
};

export type Drop = {
  id: string;
  shop_id: string;
  name: string;
  status: DropStatus;
  preorder_opens_at: string | null;
  preorder_closes_at: string | null;
  pickup_date: string | null;
  pickup_start_time: string | null;
  pickup_end_time: string | null;
  max_orders: number | null;
  order_count: number;
  waitlist_enabled: boolean;
  uses_multiple_slots: boolean;
};

export type Order = {
  id: string;
  shop_id: string;
  drop_id: string | null;
  pickup_slot_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  fulfillment_type: FulfillmentType;
  delivery_address: string | null;
  pickup_time: string | null;
  notes: string | null;
  allergen_notes: string | null;
  total_cents: number;
  payment_status: PaymentStatus;
  fulfillment_status: FulfillmentStatus;
  payment_method: string;
  selected_payment_method: PaymentMethodChoice | null;
  created_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price_cents: number;
};

export type Inquiry = {
  id: string;
  shop_id: string;
  product_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  event_date: string | null;
  message: string;
  inspiration_image_url: string | null;
  status: InquiryStatus;
  quoted_price_cents: number | null;
  baker_notes: string | null;
  created_at: string;
};

export const PLAN_LIMITS: Record<Plan, { maxProducts: number | null }> = {
  starter: { maxProducts: 15 },
  growth: { maxProducts: null }
};

export const CURATED_COLORS = ["#F65B83", "#7A9BC9", "#7BB88E", "#E5B45C", "#B98CD9"];

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function isTrialActive(shop: Shop): boolean {
  if (!shop.trial_ends_at) return false;
  return new Date(shop.trial_ends_at).getTime() > Date.now();
}

export function hasAccess(shop: Shop): boolean {
  return (
    shop.subscription_status === "active" ||
    (shop.subscription_status === "trialing" && isTrialActive(shop))
  );
}
