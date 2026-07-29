import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { formatCents } from "@/lib/types";

const supabase = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

async function atomicIncrement(
  table: string,
  id: string,
  countField: string,
  limitField: string | null,
  by: number
): Promise<{ ok: boolean; row: any }> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: current } = await supabase.from(table).select("*").eq("id", id).single();
    if (!current) return { ok: false, row: null };
    const currentCount = current[countField] ?? 0;
    const limit = limitField ? current[limitField] : null;
    if (limit != null && currentCount + by > limit) return { ok: false, row: current };
    const { data: updated, error } = await supabase
      .from(table)
      .update({ [countField]: currentCount + by })
      .eq("id", id)
      .eq(countField, currentCount)
      .select()
      .single();
    if (!error && updated) return { ok: true, row: updated };
  }
  return { ok: false, row: null };
}

export async function POST(req: Request) {
  const body = await req.json();
  const {
    shopId, dropId, pickupSlotId, customerName, customerEmail, customerPhone,
    fulfillmentType, deliveryAddress, pickupTime, notes, allergenNotes,
    selectedPaymentMethod, items, totalCents,
  } = body;

  if (!shopId || !customerName || !customerEmail || !items?.length) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const { data: shop, error: shopError } = await supabase.from("shops").select("*").eq("id", shopId).single();
  if (shopError || !shop) {
    console.error("Order creation failed to load shop:", shopError);
    return NextResponse.json({ error: shopError ? `Could not load shop: ${shopError.message}` : "Shop not found." }, { status: 404 });
  }

  let drop: any = null;
  if (dropId) {
    const { data: dropData } = await supabase.from("drops").select("*").eq("id", dropId).single();
    if (!dropData || dropData.status !== "open") {
      return NextResponse.json({ error: "This drop is no longer accepting orders." }, { status: 409 });
    }
    const result = await atomicIncrement("drops", dropId, "order_count", "max_orders", 1);
    if (!result.ok) {
      await supabase.from("drops").update({ status: "closed" }).eq("id", dropId);
      return NextResponse.json({ error: "This drop just sold out." }, { status: 409 });
    }
    drop = result.row;
    if (shop.plan === "growth" && drop.max_orders && drop.order_count >= drop.max_orders) {
      await supabase.from("drops").update({ status: "closed" }).eq("id", dropId);
    }
  }

  if (pickupSlotId) {
    const result = await atomicIncrement("pickup_slots", pickupSlotId, "order_count", "max_orders", 1);
    if (!result.ok) return NextResponse.json({ error: "That pickup slot just filled up. Please choose another." }, { status: 409 });
  }

  for (const item of items) {
    if (!item.productId) continue;
    const result = await atomicIncrement("products", item.productId, "quantity_sold", "quantity_limit", item.quantity);
    if (!result.ok) {
      return NextResponse.json({ error: `Sorry, "${item.name}" just sold out or doesn't have enough left.` }, { status: 409 });
    }
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      shop_id: shopId,
      drop_id: dropId || null,
      pickup_slot_id: pickupSlotId || null,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone || null,
      fulfillment_type: fulfillmentType || "pickup",
      delivery_address: deliveryAddress || null,
      pickup_time: pickupTime || null,
      notes: notes || null,
      allergen_notes: allergenNotes || null,
      total_cents: totalCents,
      payment_status: "unpaid",
      fulfillment_status: "pending",
      payment_method: "manual",
      selected_payment_method: selectedPaymentMethod || null,
    })
    .select()
    .single();

  if (orderError || !order) {
    return NextResponse.json({ error: orderError?.message ?? "Could not create order." }, { status: 500 });
  }

  for (const item of items) {
    const { data: orderItem, error: itemError } = await supabase
      .from("order_items")
      .insert({ order_id: order.id, product_id: item.productId, product_name: item.name, quantity: item.quantity, unit_price_cents: item.unitPriceCents })
      .select()
      .single();
    if (itemError) return NextResponse.json({ error: itemError.message }, { status: 500 });

    if (item.boxSelections?.length && orderItem) {
      const rows = item.boxSelections.map((sel: any) => ({
        order_item_id: orderItem.id, included_product_id: sel.productId, product_name: sel.name, quantity: sel.quantity,
      }));
      await supabase.from("order_item_box_selections").insert(rows);
    }
  }

  if (resend && process.env.EMAIL_FROM) {
    try {
      const methodInstruction: Record<string, string | null> = {
        etransfer: shop.etransfer_email ? `E-transfer: ${shop.etransfer_email}` : null,
        venmo: shop.venmo_handle ? `Venmo: ${shop.venmo_handle}` : null,
        cashapp: shop.cashapp_handle ? `Cash App: ${shop.cashapp_handle}` : null,
        paypal: shop.paypal_handle ? `PayPal: ${shop.paypal_handle}` : null,
        cash: "Pay with cash at pickup.",
      };
      const paymentLine =
        methodInstruction[selectedPaymentMethod] ||
        [
          shop.etransfer_email ? `E-transfer: ${shop.etransfer_email}` : null,
          shop.venmo_handle ? `Venmo: ${shop.venmo_handle}` : null,
          shop.cashapp_handle ? `Cash App: ${shop.cashapp_handle}` : null,
          shop.paypal_handle ? `PayPal: ${shop.paypal_handle}` : null,
          shop.other_payment_notes || null,
        ].filter(Boolean).join("<br/>");

      const subject = (shop.confirmation_email_subject || "Order confirmed with {shop_name}").replace("{shop_name}", shop.shop_name);
      const itemsList = items
        .map((item: any) => `${item.quantity}x ${item.name} — ${formatCents(item.unitPriceCents * item.quantity)}`)
        .join("<br/>");
      const message = (
        shop.confirmation_email_message ||
        "Hi {customer_name}, your order has been sent. Total: {total}. Please send payment via: {payment_instructions}. Your order is not confirmed as paid until the baker marks it paid."
      )
        .replace("{customer_name}", customerName)
        .replace("{shop_name}", shop.shop_name)
        .replace("{total}", formatCents(totalCents))
        .replace("{payment_instructions}", paymentLine);

      await resend.emails.send({
        from: process.env.EMAIL_FROM,
        to: customerEmail,
        subject,
        html: `<p>${message}</p><p><strong>Your order:</strong><br/>${itemsList}</p>`,
      });

      const { data: bakerUser } = await supabase.auth.admin.getUserById(shop.user_id);
      if (bakerUser?.user?.email) {
        await resend.emails.send({
          from: process.env.EMAIL_FROM, to: bakerUser.user.email, subject: `New order from ${customerName}`,
          html: `<p>You have a new order totaling ${formatCents(totalCents)}. Check your dashboard to confirm payment.</p>`,
        });
      }
    } catch (e) {
      console.error("Email send failed:", e);
    }
  }

  return NextResponse.json({ orderId: order.id });
}
