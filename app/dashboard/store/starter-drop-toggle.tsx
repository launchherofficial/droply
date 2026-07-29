"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-browser";
import { Drop } from "@/lib/types";
import Card from "@/components/card";
import { Input } from "@/components/form-fields";
import TimePicker from "@/components/time-picker";

export default function StarterDropToggle({ shopId, initialDrop }: { shopId: string; initialDrop: Drop | null }) {
  const supabase = createClient();
  const [drop, setDrop] = useState<Drop | null>(initialDrop);
  const [form, setForm] = useState({
    pickup_date: initialDrop?.pickup_date ?? "",
    pickup_start_time: initialDrop?.pickup_start_time ?? "",
    pickup_end_time: initialDrop?.pickup_end_time ?? "",
    max_orders: initialDrop?.max_orders?.toString() ?? "",
  });
  const [saving, setSaving] = useState(false);

  const isOpen = drop?.status === "open";

  async function toggleAccepting() {
    setSaving(true);
    if (drop) {
      const nextStatus = isOpen ? "closed" : "open";
      const { error } = await supabase.from("drops").update({ status: nextStatus }).eq("id", drop.id);
      if (!error) setDrop({ ...drop, status: nextStatus });
    } else {
      const { data, error } = await supabase
        .from("drops")
        .insert({
          shop_id: shopId,
          name: "Preorder drop",
          status: "open",
          pickup_date: form.pickup_date || null,
          pickup_start_time: form.pickup_start_time || null,
          pickup_end_time: form.pickup_end_time || null,
          max_orders: form.max_orders ? parseInt(form.max_orders) : null,
          uses_multiple_slots: false,
        })
        .select()
        .single();
      if (!error && data) setDrop(data);
    }
    setSaving(false);
  }

  async function saveDetails() {
    setSaving(true);
    if (drop) {
      const { error } = await supabase
        .from("drops")
        .update({
          pickup_date: form.pickup_date || null,
          pickup_start_time: form.pickup_start_time || null,
          pickup_end_time: form.pickup_end_time || null,
          max_orders: form.max_orders ? parseInt(form.max_orders) : null,
        })
        .eq("id", drop.id);
      if (!error) {
        setDrop({
          ...drop,
          pickup_date: form.pickup_date || null,
          pickup_start_time: form.pickup_start_time || null,
          pickup_end_time: form.pickup_end_time || null,
          max_orders: form.max_orders ? parseInt(form.max_orders) : null,
        });
      }
    } else {
      const { data, error } = await supabase
        .from("drops")
        .insert({
          shop_id: shopId,
          name: "Preorder drop",
          status: "draft",
          pickup_date: form.pickup_date || null,
          pickup_start_time: form.pickup_start_time || null,
          pickup_end_time: form.pickup_end_time || null,
          max_orders: form.max_orders ? parseInt(form.max_orders) : null,
          uses_multiple_slots: false,
        })
        .select()
        .single();
      if (!error && data) setDrop(data);
    }
    setSaving(false);
  }

  return (
    <Card className="mb-6">
      <p className="font-serif font-bold text-droply-espresso mb-1">Preorder drop</p>
      <p className="text-droply-muted text-xs mb-4">
        Starter includes one simple preorder drop with a single pickup time. Upgrade to Growth for multiple drops and pickup slots customers can choose from.
      </p>

      <div className="flex justify-between items-center mb-4">
        <span className="text-sm font-semibold text-droply-espresso">Accepting orders</span>
        <button onClick={toggleAccepting} disabled={saving} className={`w-10 h-5 rounded-full relative transition ${isOpen ? "bg-droply-pink" : "bg-droply-border"}`}>
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition ${isOpen ? "left-5" : "left-0.5"}`} />
        </button>
      </div>

      <div>
        <label className="block text-xs font-medium text-droply-brown mb-1">Pickup date</label>
        <Input type="date" value={form.pickup_date} onChange={(e) => setForm({ ...form, pickup_date: e.target.value })} className="mb-2" />
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <label className="block text-xs font-medium text-droply-brown mb-1">Start time</label>
            <TimePicker value={form.pickup_start_time} onChange={(v) => setForm({ ...form, pickup_start_time: v })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-droply-brown mb-1">End time</label>
            <TimePicker value={form.pickup_end_time} onChange={(v) => setForm({ ...form, pickup_end_time: v })} />
          </div>
        </div>
        <label className="block text-xs font-medium text-droply-brown mb-1">Max orders (optional)</label>
        <Input type="number" min={1} value={form.max_orders} onChange={(e) => setForm({ ...form, max_orders: e.target.value })} className="mb-3" />
        <button onClick={saveDetails} disabled={saving} className="text-sm text-droply-pink font-semibold">Save pickup details</button>
      </div>
    </Card>
  );
}
