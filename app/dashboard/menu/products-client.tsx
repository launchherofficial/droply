"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase-browser";
import { Product, BoxOption, Plan, PLAN_LIMITS, formatCents } from "@/lib/types";
import Card from "@/components/card";
import Button from "@/components/button";
import EmptyState from "@/components/empty-state";
import { Input, Textarea } from "@/components/form-fields";
import { Package, Box } from "lucide-react";

const emptyForm = { name: "", description: "", price: "", category: "", quantity_limit: "", image_url: "", is_active: true, is_inquiry: false };
const emptyBoxForm = { name: "", description: "", price: "", box_slot_count: "", image_url: "", is_active: true };

export default function ProductsClient({ shopId, plan, initialProducts }: { shopId: string; plan: Plan; initialProducts: Product[] }) {
  const supabase = createClient();
  const [products, setProducts] = useState<Product[]>(initialProducts);

  const singleItems = products.filter((p) => !p.is_box);
  const boxItems = products.filter((p) => p.is_box);
  const eligibleForBox = products.filter((p) => !p.is_box && !p.is_inquiry);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showBoxForm, setShowBoxForm] = useState(false);
  const [boxForm, setBoxForm] = useState(emptyBoxForm);
  const [editingBoxId, setEditingBoxId] = useState<string | null>(null);
  const [boxSelections, setBoxSelections] = useState<Record<string, { checked: boolean; max: string }>>({});
  const [boxUploading, setBoxUploading] = useState(false);
  const [boxSaving, setBoxSaving] = useState(false);
  const [boxError, setBoxError] = useState("");

  const maxProducts = PLAN_LIMITS[plan].maxProducts;
  const atLimit = maxProducts !== null && products.length >= maxProducts && !editingId && !editingBoxId;

  useEffect(() => {
    if (!editingBoxId) return;
    (async () => {
      const { data } = await supabase.from("box_options").select("*").eq("box_product_id", editingBoxId);
      if (data) {
        const map: Record<string, { checked: boolean; max: string }> = {};
        for (const opt of data as BoxOption[]) map[opt.included_product_id] = { checked: true, max: opt.max_quantity.toString() };
        setBoxSelections(map);
      }
    })();
  }, [editingBoxId]);

  async function uploadTo(file: File, setUrl: (url: string) => void, setUploadingFn: (v: boolean) => void) {
    setUploadingFn(true);
    const ext = file.name.split(".").pop();
    const path = `${shopId}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("images").upload(path, file);
    if (!uploadError) {
      const { data } = supabase.storage.from("images").getPublicUrl(path);
      setUrl(data.publicUrl);
    }
    setUploadingFn(false);
  }

  function startEdit(p: Product) {
    setEditingId(p.id);
    setForm({
      name: p.name, description: p.description ?? "", price: (p.price_cents / 100).toFixed(2),
      category: p.category ?? "", quantity_limit: p.quantity_limit?.toString() ?? "",
      image_url: p.image_url ?? "", is_active: p.is_active, is_inquiry: p.is_inquiry,
    });
  }
  function cancelEdit() { setEditingId(null); setForm(emptyForm); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (atLimit) return;
    setSaving(true);
    setError("");
    const payload = {
      shop_id: shopId, name: form.name, description: form.description || null,
      price_cents: form.is_inquiry ? 0 : Math.round(parseFloat(form.price || "0") * 100),
      category: form.category || null,
      quantity_limit: form.quantity_limit ? parseInt(form.quantity_limit) : null,
      image_url: form.image_url || null, is_active: form.is_active, is_box: false, is_inquiry: form.is_inquiry,
    };
    if (editingId) {
      const { data, error } = await supabase.from("products").update(payload).eq("id", editingId).select().single();
      if (error) { setError(error.message); setSaving(false); return; }
      if (data) setProducts((ps) => ps.map((p) => (p.id === editingId ? data : p)));
    } else {
      const { data, error } = await supabase.from("products").insert(payload).select().single();
      if (error) { setError(error.message); setSaving(false); return; }
      if (data) setProducts((ps) => [...ps, data]);
    }
    cancelEdit();
    setSaving(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this product?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (!error) setProducts((ps) => ps.filter((p) => p.id !== id));
  }

  function startEditBox(p: Product) {
    setEditingBoxId(p.id);
    setShowBoxForm(true);
    setBoxForm({
      name: p.name, description: p.description ?? "", price: (p.price_cents / 100).toFixed(2),
      box_slot_count: p.box_slot_count?.toString() ?? "", image_url: p.image_url ?? "", is_active: p.is_active,
    });
  }
  function cancelBoxEdit() { setEditingBoxId(null); setBoxForm(emptyBoxForm); setBoxSelections({}); setShowBoxForm(false); }

  async function handleBoxSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (atLimit) return;
    setBoxSaving(true);
    setBoxError("");
    if (!boxForm.box_slot_count) { setBoxError("Set how many items fit in the box."); setBoxSaving(false); return; }

    const payload = {
      shop_id: shopId, name: boxForm.name, description: boxForm.description || null,
      price_cents: Math.round(parseFloat(boxForm.price || "0") * 100),
      image_url: boxForm.image_url || null, is_active: boxForm.is_active,
      is_box: true, box_slot_count: parseInt(boxForm.box_slot_count), is_inquiry: false,
    };

    let boxId = editingBoxId;
    if (editingBoxId) {
      const { data, error } = await supabase.from("products").update(payload).eq("id", editingBoxId).select().single();
      if (error) { setBoxError(error.message); setBoxSaving(false); return; }
      if (data) setProducts((ps) => ps.map((p) => (p.id === editingBoxId ? data : p)));
    } else {
      const { data, error } = await supabase.from("products").insert(payload).select().single();
      if (error) { setBoxError(error.message); setBoxSaving(false); return; }
      if (data) { setProducts((ps) => [...ps, data]); boxId = data.id; }
    }

    if (boxId) {
      await supabase.from("box_options").delete().eq("box_product_id", boxId);
      const rows = Object.entries(boxSelections)
        .filter(([, v]) => v.checked)
        .map(([includedId, v]) => ({ box_product_id: boxId, included_product_id: includedId, max_quantity: parseInt(v.max) || 1 }));
      if (rows.length > 0) await supabase.from("box_options").insert(rows);
    }
    cancelBoxEdit();
    setBoxSaving(false);
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-2xl font-bold text-droply-espresso">Products</h1>
        {maxProducts !== null && (
          <p className="text-droply-brown text-sm mt-1">
            {products.length} / {maxProducts} products used on Starter — <a href="/pricing" className="text-droply-pink underline">upgrade to Growth</a> for more.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <Card><p className="text-droply-muted text-xs uppercase font-semibold">Total products</p><p className="text-xl font-bold text-droply-espresso font-serif">{products.length}</p></Card>
        <Card><p className="text-droply-muted text-xs uppercase font-semibold">Active</p><p className="text-xl font-bold text-droply-espresso font-serif">{products.filter((p) => p.is_active).length}</p></Card>
        <Card><p className="text-droply-muted text-xs uppercase font-semibold">Sold out</p><p className="text-xl font-bold text-droply-espresso font-serif">{products.filter((p) => p.quantity_limit != null && p.quantity_sold >= p.quantity_limit).length}</p></Card>
        <Card><p className="text-droply-muted text-xs uppercase font-semibold">Bundles</p><p className="text-xl font-bold text-droply-espresso font-serif">{boxItems.length}</p></Card>
      </div>

      <div className="mb-10">
        <div className="flex items-center gap-2 mb-4">
          <Package size={18} className="text-droply-pink" />
          <h2 className="font-serif text-xl font-bold text-droply-espresso">Products</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            {atLimit ? (
              <Card className="text-center"><p className="text-droply-espresso font-medium">You've reached your Starter limit of {maxProducts} products.</p></Card>
            ) : (
              <Card>
                <p className="font-semibold text-droply-espresso mb-3">{editingId ? "Edit product" : "Add a product"}</p>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <Input required placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <Textarea placeholder="Description" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  <label className="flex items-center gap-2 text-sm text-droply-espresso">
                    <input type="checkbox" checked={form.is_inquiry} onChange={(e) => setForm({ ...form, is_inquiry: e.target.checked })} />
                    Custom inquiry (no fixed price, customers request a quote)
                  </label>
                  {!form.is_inquiry && <Input required type="number" step="0.01" min="0" placeholder="Price (USD)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />}
                  <Input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                  {!form.is_inquiry && <Input type="number" min="0" placeholder="Quantity limit (optional)" value={form.quantity_limit} onChange={(e) => setForm({ ...form, quantity_limit: e.target.value })} />}
                  <div>
                    <label className="block text-xs font-medium text-droply-brown mb-1">Photo</label>
                    <input type="file" accept="image/*" className="text-xs" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadTo(f, (url) => setForm((fm) => ({ ...fm, image_url: url })), setUploading); }} />
                    {uploading && <p className="text-xs text-droply-muted mt-1">Uploading...</p>}
                    {form.image_url && <img src={form.image_url} className="mt-2 w-16 h-16 object-cover rounded-xl" alt="" />}
                  </div>
                  <label className="flex items-center gap-2 text-sm text-droply-espresso">
                    <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                    Active
                  </label>
                  {error && <p className="text-red-600 text-sm">{error}</p>}
                  <div className="flex gap-3">
                    <Button disabled={saving || uploading}>{saving ? "Saving..." : editingId ? "Save changes" : "Add product"}</Button>
                    {editingId && <Button type="button" variant="outline" onClick={cancelEdit}>Cancel</Button>}
                  </div>
                </form>
              </Card>
            )}
          </div>
          <div className="space-y-3">
            {singleItems.length === 0 && <EmptyState title="No products yet" description="Add your first product." />}
            {singleItems.map((p) => {
              const remaining = p.quantity_limit != null ? p.quantity_limit - p.quantity_sold : null;
              return (
                <Card key={p.id} className="flex gap-4 items-center">
                  {p.image_url ? <img src={p.image_url} alt={p.name} className="w-14 h-14 object-cover rounded-xl" /> : <div className="w-14 h-14 bg-droply-lightPink rounded-xl" />}
                  <div className="flex-1">
                    <p className="font-medium text-droply-espresso text-sm">
                      {p.name} {p.is_inquiry && <span className="text-[10px] bg-droply-lightPink text-droply-pink font-semibold px-1.5 py-0.5 rounded-full">INQUIRY</span>} {!p.is_active && <span className="text-xs text-red-500">(inactive)</span>}
                    </p>
                    <p className="text-droply-muted text-xs">{p.is_inquiry ? "Custom pricing" : formatCents(p.price_cents)}</p>
                    {remaining !== null && <p className={`text-xs ${remaining <= 0 ? "text-red-500 font-semibold" : "text-droply-muted"}`}>{remaining <= 0 ? "Sold out" : `${remaining} left`}</p>}
                  </div>
                  <button onClick={() => startEdit(p)} className="text-xs text-droply-pink font-medium">Edit</button>
                  <button onClick={() => handleDelete(p.id)} className="text-xs text-red-500 font-medium">Delete</button>
                </Card>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t-2 border-droply-border pt-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Box size={18} className="text-droply-pink" />
            <h2 className="font-serif text-xl font-bold text-droply-espresso">Bundles & Boxes</h2>
          </div>
          {!showBoxForm && <Button onClick={() => setShowBoxForm(true)} disabled={atLimit}>+ Create a bundle</Button>}
        </div>
        <p className="text-droply-brown text-sm mb-4">
          A bundle is something like "Box of 6" where the customer picks which flavors from your Products go inside.
        </p>

        {showBoxForm && (
          <Card className="mb-6">
            <p className="font-semibold text-droply-espresso mb-3">{editingBoxId ? "Edit bundle" : "New bundle"}</p>
            <form onSubmit={handleBoxSubmit} className="space-y-3">
              <Input required placeholder="Bundle name (e.g. Box of 6)" value={boxForm.name} onChange={(e) => setBoxForm({ ...boxForm, name: e.target.value })} />
              <Textarea placeholder="Description" rows={2} value={boxForm.description} onChange={(e) => setBoxForm({ ...boxForm, description: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-droply-brown mb-1">Price for the whole box</label>
                  <Input required type="number" step="0.01" min="0" placeholder="e.g. 22.00" value={boxForm.price} onChange={(e) => setBoxForm({ ...boxForm, price: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-droply-brown mb-1">How many items fit in the box</label>
                  <Input required type="number" min={2} max={24} placeholder="e.g. 6" value={boxForm.box_slot_count} onChange={(e) => setBoxForm({ ...boxForm, box_slot_count: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-droply-brown mb-1">Photo</label>
                <input type="file" accept="image/*" className="text-xs" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadTo(f, (url) => setBoxForm((fm) => ({ ...fm, image_url: url })), setBoxUploading); }} />
                {boxUploading && <p className="text-xs text-droply-muted mt-1">Uploading...</p>}
                {boxForm.image_url && <img src={boxForm.image_url} className="mt-2 w-16 h-16 object-cover rounded-xl" alt="" />}
              </div>

              <div className="bg-droply-cream rounded-xl p-3">
                <p className="text-xs font-medium text-droply-brown mb-2">
                  Which products from your Products list can customers choose from, and how many of each?
                </p>
                {eligibleForBox.length === 0 && <p className="text-xs text-droply-muted">Add your individual flavors as Products first (above), then come back here.</p>}
                <div className="space-y-2">
                  {eligibleForBox.map((p) => {
                    const sel = boxSelections[p.id] ?? { checked: false, max: "" };
                    return (
                      <div key={p.id} className="flex items-center gap-2 bg-white rounded-lg px-2 py-1.5">
                        <input type="checkbox" checked={sel.checked} onChange={(e) => setBoxSelections((bs) => ({ ...bs, [p.id]: { checked: e.target.checked, max: sel.max || boxForm.box_slot_count || "1" } }))} />
                        <span className="text-xs text-droply-espresso flex-1">{p.name}</span>
                        {sel.checked && (
                          <select value={sel.max} onChange={(e) => setBoxSelections((bs) => ({ ...bs, [p.id]: { ...sel, max: e.target.value } }))} className="border border-droply-border rounded-lg px-2 py-1 text-xs">
                            {Array.from({ length: 19 }, (_, i) => i + 2).map((n) => (<option key={n} value={n}>max {n}</option>))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-droply-espresso">
                <input type="checkbox" checked={boxForm.is_active} onChange={(e) => setBoxForm({ ...boxForm, is_active: e.target.checked })} />
                Active
              </label>

              {boxError && <p className="text-red-600 text-sm">{boxError}</p>}
              <div className="flex gap-3">
                <Button disabled={boxSaving || boxUploading}>{boxSaving ? "Saving..." : editingBoxId ? "Save bundle" : "Create bundle"}</Button>
                <Button type="button" variant="outline" onClick={cancelBoxEdit}>Cancel</Button>
              </div>
            </form>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {boxItems.length === 0 && !showBoxForm && <EmptyState title="No bundles yet" description="Create a box or bundle customers can build themselves." />}
          {boxItems.map((p) => (
            <Card key={p.id} className="flex gap-4 items-center">
              {p.image_url ? <img src={p.image_url} alt={p.name} className="w-14 h-14 object-cover rounded-xl" /> : <div className="w-14 h-14 bg-droply-lightPink rounded-xl" />}
              <div className="flex-1">
                <p className="font-medium text-droply-espresso text-sm">{p.name} <span className="text-[10px] bg-droply-lightPink text-droply-pink font-semibold px-1.5 py-0.5 rounded-full">BOX OF {p.box_slot_count}</span></p>
                <p className="text-droply-muted text-xs">{formatCents(p.price_cents)}</p>
              </div>
              <button onClick={() => startEditBox(p)} className="text-xs text-droply-pink font-medium">Edit</button>
              <button onClick={() => handleDelete(p.id)} className="text-xs text-red-500 font-medium">Delete</button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
