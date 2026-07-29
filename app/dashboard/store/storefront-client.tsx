"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";
import { Shop, FaqItem, CURATED_COLORS } from "@/lib/types";
import Card from "@/components/card";
import Button from "@/components/button";
import CopyLinkButton from "@/components/copy-link-button";
import { Input, Textarea } from "@/components/form-fields";
import TimePicker from "@/components/time-picker";

export default function StorefrontClient({ shop }: { shop: Shop }) {
  const supabase = createClient();
  const isGrowth = shop.plan === "growth";

  const [form, setForm] = useState({
    logo_url: shop.logo_url ?? "",
    profile_image_url: shop.profile_image_url ?? "",
    shop_name: shop.shop_name,
    hero_headline: shop.hero_headline,
    hero_subheadline: shop.hero_subheadline,
    button_text: shop.button_text,
    secondary_button_enabled: shop.secondary_button_enabled,
    secondary_button_text: shop.secondary_button_text,
    primary_color: shop.primary_color,
    pickup_window_start: shop.pickup_window_start ?? "",
    pickup_window_end: shop.pickup_window_end ?? "",
    pickup_address: shop.pickup_address ?? "",
    pickup_instructions: shop.pickup_instructions ?? "",
    parking_note: shop.parking_note ?? "",
    allow_pickup_time_choice: shop.allow_pickup_time_choice,
    offers_pickup: shop.offers_pickup,
    offers_delivery: shop.offers_delivery,
    delivery_notes: shop.delivery_notes ?? "",
    delivery_fee: shop.delivery_fee_cents ? (shop.delivery_fee_cents / 100).toFixed(2) : "",
    etransfer_email: shop.etransfer_email ?? "",
    venmo_handle: shop.venmo_handle ?? "",
    cashapp_handle: shop.cashapp_handle ?? "",
    paypal_handle: shop.paypal_handle ?? "",
    other_payment_notes: shop.other_payment_notes ?? "",
  });
  const [faqs, setFaqs] = useState<FaqItem[]>(shop.faqs ?? []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [isPublished, setIsPublished] = useState(shop.is_published);
  const [publishing, setPublishing] = useState(false);

  async function uploadImage(file: File, field: "logo_url" | "profile_image_url") {
    setUploading(true);
    setError("");
    const ext = file.name.split(".").pop();
    const path = `${shop.id}/${field}-${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("images").upload(path, file);
    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }
    const { data } = supabase.storage.from("images").getPublicUrl(path);
    setForm((f) => ({ ...f, [field]: data.publicUrl }));
    setUploading(false);
  }

  function addFaq() {
    setFaqs((f) => [...f, { id: crypto.randomUUID(), question: "", answer: "" }]);
  }
  function updateFaq(id: string, field: "question" | "answer", value: string) {
    setFaqs((f) => f.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  }
  function removeFaq(id: string) {
    setFaqs((f) => f.filter((item) => item.id !== id));
  }

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setError("");
    const { error } = await supabase
      .from("shops")
      .update({
        logo_url: form.logo_url || null,
        profile_image_url: form.profile_image_url || null,
        shop_name: form.shop_name,
        hero_headline: form.hero_headline,
        hero_subheadline: form.hero_subheadline,
        button_text: form.button_text,
        secondary_button_enabled: form.secondary_button_enabled,
        secondary_button_text: form.secondary_button_text,
        primary_color: form.primary_color,
        pickup_window_start: form.pickup_window_start || null,
        pickup_window_end: form.pickup_window_end || null,
        pickup_address: form.pickup_address || null,
        pickup_instructions: form.pickup_instructions || null,
        parking_note: form.parking_note || null,
        allow_pickup_time_choice: form.allow_pickup_time_choice,
        offers_pickup: form.offers_pickup,
        offers_delivery: form.offers_delivery,
        delivery_notes: form.delivery_notes || null,
        delivery_fee_cents: form.delivery_fee ? Math.round(parseFloat(form.delivery_fee) * 100) : 0,
        etransfer_email: form.etransfer_email || null,
        venmo_handle: form.venmo_handle || null,
        cashapp_handle: form.cashapp_handle || null,
        paypal_handle: form.paypal_handle || null,
        other_payment_notes: form.other_payment_notes || null,
        faqs,
      })
      .eq("id", shop.id);
    if (error) setError(error.message);
    else {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  }

  async function togglePublish() {
    setPublishing(true);
    const next = !isPublished;
    const { error } = await supabase.from("shops").update({ is_published: next }).eq("id", shop.id);
    if (!error) setIsPublished(next);
    setPublishing(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl font-bold text-droply-espresso">Storefront</h1>
          <p className="text-droply-brown text-sm">
            Customize what customers see when they open your bakery storefront.{" "}
            {isPublished ? (
              <span className="text-droply-success font-semibold">Live — customers can see this.</span>
            ) : (
              <span className="text-droply-warning font-semibold">Draft — not visible to customers yet.</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CopyLinkButton slug={shop.slug} />
          <Link href={`/shop/${shop.slug}`} target="_blank" className="text-sm border border-droply-border text-droply-espresso px-4 py-2 rounded-xl font-medium hover:bg-droply-cream">
            Preview
          </Link>
          <button
            onClick={togglePublish}
            disabled={publishing}
            className={`text-sm px-4 py-2 rounded-xl font-semibold disabled:opacity-50 ${isPublished ? "border border-droply-border text-droply-espresso" : "bg-droply-pink text-white"}`}
          >
            {publishing ? "..." : isPublished ? "Unpublish" : "Publish"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card>
            <p className="font-semibold text-droply-espresso mb-3">Branding</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-droply-brown mb-1">Logo</label>
                <input type="file" accept="image/*" className="text-xs" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f, "logo_url"); }} />
              </div>
              <div>
                <label className="block text-xs font-medium text-droply-brown mb-1">Storefront name</label>
                <Input value={form.shop_name} onChange={(e) => setForm({ ...form, shop_name: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-droply-brown mb-1">Primary color</label>
                <div className="flex gap-2 flex-wrap">
                  {CURATED_COLORS.map((c) => (
                    <button key={c} onClick={() => setForm({ ...form, primary_color: c })} style={{ background: c }} className={`w-7 h-7 rounded-full ${form.primary_color === c ? "ring-2 ring-offset-1 ring-droply-espresso" : ""}`} />
                  ))}
                  {isGrowth && (
                    <input type="color" value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} className="w-7 h-7 rounded-full border-none p-0 cursor-pointer" />
                  )}
                </div>
                {!isGrowth && <p className="text-xs text-droply-muted mt-1">Full custom color picker is a <a href="/pricing" className="text-droply-pink underline">Growth</a> feature.</p>}
              </div>
            </div>
          </Card>

          <Card>
            <p className="font-semibold text-droply-espresso mb-3">Header text</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-droply-brown mb-1">Hero headline</label>
                <Input value={form.hero_headline} onChange={(e) => setForm({ ...form, hero_headline: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-droply-brown mb-1">Hero subheadline</label>
                <Textarea rows={3} value={form.hero_subheadline} onChange={(e) => setForm({ ...form, hero_subheadline: e.target.value })} />
              </div>
            </div>
          </Card>

          <Card>
            <p className="font-semibold text-droply-espresso mb-3">Buttons</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-droply-brown mb-1">Primary button text</label>
                <Input value={form.button_text} onChange={(e) => setForm({ ...form, button_text: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 text-sm text-droply-espresso">
                <input type="checkbox" checked={form.secondary_button_enabled} disabled={!isGrowth} onChange={(e) => setForm({ ...form, secondary_button_enabled: e.target.checked })} />
                Second storefront button {!isGrowth && <span className="text-droply-pink text-xs">(Growth)</span>}
              </label>
              {form.secondary_button_enabled && (
                <Input value={form.secondary_button_text} onChange={(e) => setForm({ ...form, secondary_button_text: e.target.value })} />
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <p className="font-semibold text-droply-espresso mb-3">Fulfillment</p>
            <div className="space-y-2 mb-3">
              <label className="flex items-center gap-2 text-sm text-droply-espresso">
                <input type="checkbox" checked={form.offers_pickup} onChange={(e) => setForm({ ...form, offers_pickup: e.target.checked })} />
                Offer pickup
              </label>
              <label className="flex items-center gap-2 text-sm text-droply-espresso">
                <input type="checkbox" checked={form.offers_delivery} onChange={(e) => setForm({ ...form, offers_delivery: e.target.checked })} />
                Offer delivery
              </label>
            </div>

            {form.offers_pickup && (
              <div className="space-y-3 mb-4">
                <Input placeholder="Pickup address" value={form.pickup_address} onChange={(e) => setForm({ ...form, pickup_address: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-droply-brown mb-1">Start</label>
                    <TimePicker value={form.pickup_window_start} onChange={(v) => setForm({ ...form, pickup_window_start: v })} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-droply-brown mb-1">End</label>
                    <TimePicker value={form.pickup_window_end} onChange={(v) => setForm({ ...form, pickup_window_end: v })} />
                  </div>
                </div>
                <Textarea rows={2} placeholder="Pickup instructions" value={form.pickup_instructions} onChange={(e) => setForm({ ...form, pickup_instructions: e.target.value })} />
                <Input placeholder="Parking note (optional)" value={form.parking_note} onChange={(e) => setForm({ ...form, parking_note: e.target.value })} />
                <label className="flex items-center gap-2 text-sm text-droply-espresso">
                  <input type="checkbox" checked={form.allow_pickup_time_choice} onChange={(e) => setForm({ ...form, allow_pickup_time_choice: e.target.checked })} />
                  Let customers choose pickup time at checkout
                </label>
              </div>
            )}

            {form.offers_delivery && (
              <div className="space-y-3">
                <Textarea rows={2} placeholder="Delivery notes (areas covered, timing, etc.)" value={form.delivery_notes} onChange={(e) => setForm({ ...form, delivery_notes: e.target.value })} />
                <Input type="number" step="0.01" min="0" placeholder="Delivery fee (USD, optional)" value={form.delivery_fee} onChange={(e) => setForm({ ...form, delivery_fee: e.target.value })} />
              </div>
            )}
          </Card>

          <Card>
            <p className="font-semibold text-droply-espresso mb-3">Payment instructions</p>
            <div className="space-y-3">
              <Input placeholder="E-transfer email" value={form.etransfer_email} onChange={(e) => setForm({ ...form, etransfer_email: e.target.value })} />
              <Input placeholder="Venmo handle" value={form.venmo_handle} onChange={(e) => setForm({ ...form, venmo_handle: e.target.value })} />
              <Input placeholder="Cash App handle" value={form.cashapp_handle} onChange={(e) => setForm({ ...form, cashapp_handle: e.target.value })} />
              <Input placeholder="PayPal" value={form.paypal_handle} onChange={(e) => setForm({ ...form, paypal_handle: e.target.value })} />
              <Textarea rows={2} placeholder="Other payment notes (cash, bank transfer, etc.)" value={form.other_payment_notes} onChange={(e) => setForm({ ...form, other_payment_notes: e.target.value })} />
            </div>
          </Card>

          <Card>
            <p className="font-semibold text-droply-espresso mb-3">FAQ</p>
            <div className="space-y-3">
              {faqs.map((f) => (
                <div key={f.id} className="border border-droply-border rounded-xl p-3 space-y-2">
                  <Input placeholder="Question" value={f.question} onChange={(e) => updateFaq(f.id, "question", e.target.value)} />
                  <Textarea placeholder="Answer" rows={2} value={f.answer} onChange={(e) => updateFaq(f.id, "answer", e.target.value)} />
                  <button onClick={() => removeFaq(f.id)} className="text-xs text-red-500 font-medium">Remove</button>
                </div>
              ))}
              <button onClick={addFaq} className="text-sm text-droply-pink font-medium border border-droply-border rounded-xl px-4 py-1.5 w-full">+ Add question</button>
            </div>
          </Card>
        </div>
      </div>

      {error && <p className="text-red-600 text-sm mt-4">{error}</p>}
      {saved && <p className="text-droply-success text-sm mt-4">Saved!</p>}

      <div className="mt-6">
        <Button onClick={handleSave} disabled={saving || uploading}>{saving ? "Saving..." : "Save changes"}</Button>
      </div>
    </div>
  );
}
