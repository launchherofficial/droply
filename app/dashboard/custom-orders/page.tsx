import { createClient } from "@/lib/supabase-server";
import InquiriesClient from "./inquiries-client";

export default async function InquiriesPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: shop } = await supabase
    .from("shops")
    .select("*")
    .eq("user_id", user!.id)
    .single();

  const { data: inquiries } = await supabase
    .from("inquiries")
    .select("*, products(name)")
    .eq("shop_id", shop!.id)
    .order("created_at", { ascending: false });

  return <InquiriesClient initialInquiries={inquiries ?? []} />;
}
