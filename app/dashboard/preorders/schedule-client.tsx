"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-browser";
import { Drop, PickupSlot } from "@/lib/types";
import Card from "@/components/card";
import Button from "@/components/button";
import Badge from "@/components/badge";
import EmptyState from "@/components/empty-state";
import { Input } from "@/components/form-fields";
import TimePicker from "@/components/time-picker";

type DropWithSlots = Drop & { pickup_slots: PickupSlot[] };
const emptyDropForm = { name: "", preorder_opens_at: "", preorder_closes_at: "", waitlist_enabled: false };
const emptySlotForm = { pickup_date: "", start_time: "", end_time: "", max_orders: "" };

export default function ScheduleClient({ shopId, initialDrops }: { shopId: string; initialDrops: DropWithSlots[] }) {
  const supabase = createClient();
  const [drops, setDrops] = useState<DropWithSlots[]>(initialDrops);
  const [form, setForm] = useState(emptyDropForm);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [slotForms, setSlotForms] = useState<Record<string, typeof emptySlotForm>>({});
  const [addingSlotFor, setAddingSlotFor] = useState<string | null>(null);

  async function handleCreateDrop(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const { data, error } = await supabase
      .from("drops")
      .insert({ shop_id: shopId, name: form.name, status: "draft", preorder_opens_at: form.preorder_opens_at || null, preorder_closes_at: form.preorder_closes_at || null, waitlist_enabled: form.waitlist_enabled, uses_multiple_slots: true })
      .select().single();
    if (error) setError(error.message);
    else if (data) { setDrops((d) => [{ ...data, pickup_slots: [] }, ...d]); setForm(emptyDropForm); setShowForm(false); }
    setSaving(false);
  }

  async function updateStatus(drop: DropWithSlots, status: "open" | "closed") {
    const { error } = await supabase.from("drops").update({ status }).eq("id", drop.id);
    if (!error) setDrops((ds) => ds.map((d) => (d.id === drop.id ? { ...d, status } : d)));
  }

  async function handleDeleteDrop(id: string) {
    if (!confirm("Delete this drop?")) return;
    const { error } = await supabase.from("drops").delete().eq("id", id);
    if (!error) setDrops((ds) => ds.filter((d) => d.id !== id));
  }

  async function handleAddSlot(dropId: string) {
    const f = slotForms[dropId] ?? emptySlotForm;
    const { data, error } = await supabase
      .from("pickup_slots")
      .insert({ drop_id: dropId, pickup_date: f.pickup_date || null, start_time: f.start_time || null, end_time: f.end_time || null, max_orders: f.max_orders ? parseInt(f.max_orders) : null })
      .select().single();
    if (!error && data) {
      setDrops((ds) => ds.map((d) => (d.id === dropId ? { ...d, pickup_slots: [...d.pickup_slots, data] } : d)));
      setSlotForms((sf) => ({ ...sf, [dropId]: emptySlotForm }));
      setAddingSlotFor(null);
    }
  }

  async function handleDeleteSlot(dropId: string, slotId: string) {
    const { error } = await supabase.from("pickup_slots").delete().eq("id", slotId);
    if (!error) setDrops((ds) => ds.map((d) => (d.id === dropId ? { ...d, pickup_slots: d.pickup_slots.filter((s) => s.id !== slotId) } : d)));
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-serif text-2xl font-bold text-droply-espresso">Schedule</h1>
        <Button onClick={() => setShowForm((v) => !v)}>+ Create new drop</Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <form onSubmit={handleCreateDrop} className="space-y-4">
            <Input required placeholder="Drop name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-xs font-medium text-droply-brown mb-1">Preorder opens</label><Input type="datetime-local" value={form.preorder_opens_at} onChange={(e) => setForm({ ...form, preorder_opens_at: e.target.value })} /></div>
              <div><label className="block text-xs font-medium text-droply-brown mb-1">Preorder closes</label><Input type="datetime-local" value={form.preorder_closes_at} onChange={(e) => setForm({ ...form, preorder_closes_at: e.target.value })} /></div>
            </div>
            <label className="flex items-center gap-2 text-sm text-droply-espresso">
              <input type="checkbox" checked={form.waitlist_enabled} onChange={(e) => setForm({ ...form, waitlist_enabled: e.target.checked })} />
              Enable waitlist when sold out
            </label>
            <p className="text-xs text-droply-muted">Add pickup slots after creating the drop, each slot can have its own capacity.</p>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <Button disabled={saving}>{saving ? "Creating..." : "Create drop"}</Button>
          </form>
        </Card>
      )}

      <div className="space-y-4">
        {drops.length === 0 && <EmptyState title="No drops scheduled" description="Create your first preorder drop to start taking orders." />}
        {drops.map((drop) => (
          <Card key={drop.id}>
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="font-semibold text-droply-espresso flex items-center gap-2">
                  {drop.name}
                  <Badge variant={drop.status === "open" ? "success" : drop.status === "closed" ? "neutral" : "warning"}>{drop.status}</Badge>
                </p>
                {drop.waitlist_enabled && <p className="text-droply-muted text-xs mt-1">Waitlist enabled</p>}
              </div>
              <div className="flex gap-2">
                {drop.status !== "open" && <button onClick={() => updateStatus(drop, "open")} className="text-xs text-droply-success font-medium px-3 py-1.5 border border-droply-border rounded-xl">Open</button>}
                {drop.status === "open" && <button onClick={() => updateStatus(drop, "closed")} className="text-xs text-droply-brown font-medium px-3 py-1.5 border border-droply-border rounded-xl">Close drop</button>}
                <button onClick={() => handleDeleteDrop(drop.id)} className="text-xs text-red-500 font-medium px-3 py-1.5">Delete</button>
              </div>
            </div>

            <div className="space-y-2 mb-2">
              {drop.pickup_slots.map((slot) => {
                const full = slot.max_orders != null && slot.order_count >= slot.max_orders;
                return (
                  <div key={slot.id} className="flex justify-between items-center bg-droply-cream rounded-xl px-3 py-2 text-sm">
                    <span className="text-droply-espresso">{slot.pickup_date} · {slot.start_time}–{slot.end_time}</span>
                    <div className="flex items-center gap-3">
                      <span className={full ? "text-droply-success font-semibold text-xs" : "text-droply-brown text-xs"}>{slot.max_orders ? (full ? "Full" : `${slot.order_count}/${slot.max_orders}`) : `${slot.order_count} booked`}</span>
                      <button onClick={() => handleDeleteSlot(drop.id, slot.id)} className="text-red-500 text-xs font-medium">Remove</button>
                    </div>
                  </div>
                );
              })}
            </div>

            {addingSlotFor === drop.id ? (
              <div className="border border-droply-border rounded-xl p-3 space-y-2 mt-2">
                <Input type="date" value={slotForms[drop.id]?.pickup_date ?? ""} onChange={(e) => setSlotForms((sf) => ({ ...sf, [drop.id]: { ...(sf[drop.id] ?? emptySlotForm), pickup_date: e.target.value } }))} />
                <div className="grid grid-cols-2 gap-2">
                  <div><p className="text-xs text-droply-brown mb-1">Start</p><TimePicker value={slotForms[drop.id]?.start_time ?? ""} onChange={(v) => setSlotForms((sf) => ({ ...sf, [drop.id]: { ...(sf[drop.id] ?? emptySlotForm), start_time: v } }))} /></div>
                  <div><p className="text-xs text-droply-brown mb-1">End</p><TimePicker value={slotForms[drop.id]?.end_time ?? ""} onChange={(v) => setSlotForms((sf) => ({ ...sf, [drop.id]: { ...(sf[drop.id] ?? emptySlotForm), end_time: v } }))} /></div>
                </div>
                <Input type="number" min={1} placeholder="Max orders" value={slotForms[drop.id]?.max_orders ?? ""} onChange={(e) => setSlotForms((sf) => ({ ...sf, [drop.id]: { ...(sf[drop.id] ?? emptySlotForm), max_orders: e.target.value } }))} />
                <div className="flex gap-2">
                  <Button onClick={() => handleAddSlot(drop.id)}>Add slot</Button>
                  <Button variant="outline" onClick={() => setAddingSlotFor(null)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <button onClick={() => setAddingSlotFor(drop.id)} className="text-sm text-droply-pink font-medium border border-dashed border-droply-pink rounded-xl px-4 py-1.5 mt-2">+ Add pickup slot</button>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
