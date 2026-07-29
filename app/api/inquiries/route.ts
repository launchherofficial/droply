import { NextResponse } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { Resend } from "resend";

const supabase = createServiceClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function POST(req: Request) {
  const { shopId, productId, customerName, customerEmail, customerPhone, message } = await req.json();

  if (!shopId || !customerName || !customerEmail || !message) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const { data: inquiry, error } = await supabase
    .from("inquiries")
    .insert({
      shop_id: shopId,
      product_id: productId || null,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone || null,
      message,
      status: "new",
    })
    .select()
    .single();

  if (error || !inquiry) {
    return NextResponse.json({ error: error?.message ?? "Could not submit inquiry." }, { status: 500 });
  }

  if (resend && process.env.EMAIL_FROM) {
    try {
      const { data: shop } = await supabase.from("shops").select("shop_name, user_id").eq("id", shopId).single();
      if (shop) {
        const { data: bakerUser } = await supabase.auth.admin.getUserById(shop.user_id);
        if (bakerUser?.user?.email) {
          await resend.emails.send({
            from: process.env.EMAIL_FROM,
            to: bakerUser.user.email,
            subject: `New custom inquiry from ${customerName}`,
            html: `<p>${customerName} (${customerEmail}) sent a request:</p><p>${message}</p>`,
          });
        }
      }
    } catch (e) {
      console.error("Inquiry notification email failed:", e);
    }
  }

  return NextResponse.json({ success: true });
}
