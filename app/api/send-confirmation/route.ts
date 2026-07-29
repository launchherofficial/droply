import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { Resend } from "resend";

const supabase = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const STATUS_MESSAGES: Record<string, string> = {
  in_progress: "Your order is being baked right now!",
  ready: "Your order is ready! Time to arrange pickup or delivery.",
  completed: "Your order is complete. Thanks for supporting a home baker!",
  cancelled: "Your order has been cancelled. Reach out to the baker with any questions.",
};

export async function POST(req: Request) {
  if (!resend || !process.env.EMAIL_FROM) return NextResponse.json({ skipped: true });
  const { orderId, newStatus } = await req.json();
  const { data: order } = await supabase.from("orders").select("*, shops(shop_name)").eq("id", orderId).single();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  const message = STATUS_MESSAGES[newStatus];
  if (!message) return NextResponse.json({ skipped: true });
  try {
    await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: order.customer_email,
      subject: `Update on your order from ${order.shops?.shop_name ?? "your baker"}`,
      html: `<p>Hi ${order.customer_name},</p><p>${message}</p>`,
    });
  } catch (e) {
    console.error("Status email failed:", e);
  }
  return NextResponse.json({ sent: true });
}
