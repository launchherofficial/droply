"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-browser";
import { Shop, isTrialActive } from "@/lib/types";
import Card from "@/components/card";
import Button from "@/components/button";
import { Input } from "@/components/form-fields";
import CancelFlowModal from "@/components/cancel-flow-modal";

export default function SettingsPage() {
  const supabase = createClient();
  const [shop, setShop] = useState<Shop | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data } = await supabase.from("shops").select("*").eq("user_id", user!.id).single();
      setShop(data);
    })();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!shop) return;
    setSaving(true);
    setSaved(false);
    const { error } = await supabase
      .from("shops")
      .update({
        shop_name: shop.shop_name,
        confirmation_email_subject: shop.confirmation_email_subject,
        confirmation_email_message: shop.confirmation_email_message,
        closed_message: shop.closed_message,
      })
      .eq("id", shop.id);
    if (!error) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  }

  async function openBillingPortal() {
    setPortalLoading(true);
    const res = await fetch("/api/stripe/portal", { method: "POST" });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    else alert(data.error ?? "Could not open billing portal.");
    setPortalLoading(false);
  }

  async function startPlan(plan: "starter" | "growth") {
    setPortalLoading(true);
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan }),
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    else alert(data.error ?? "Could not start checkout.");
    setPortalLoading(false);
  }

  if (!shop) return <p className="text-droply-muted">Loading...</p>;
  const trialing = shop.subscription_status === "trialing" && isTrialActive(shop);

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="font-serif text-2xl font-bold text-droply-espresso">Settings</h1>

      <Card>
        <p className="font-semibold text-droply-espresso mb-1">Billing</p>
        <p className="text-droply-muted text-sm mb-4">
          Current plan: <span className="font-medium text-droply-espresso capitalize">{shop.plan}</span> ·{" "}
          <span className="capitalize">{trialing ? "Free trial" : shop.subscription_status}</span>
        </p>
        {shop.stripe_customer_id ? (
          <div className="flex items-center gap-4">
            <Button variant="secondary" onClick={openBillingPortal} disabled={portalLoading}>
              {portalLoading ? "Loading..." : "Manage billing"}
            </Button>
            <button onClick={() => setShowCancelModal(true)} className="text-sm text-droply-muted hover:text-red-500 font-medium">
              Cancel plan
            </button>
          </div>
        ) : (
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => startPlan("starter")} disabled={portalLoading}>Start Starter — $15/mo</Button>
            <Button onClick={() => startPlan("growth")} disabled={portalLoading}>Start Growth — $29/mo</Button>
          </div>
        )}
      </Card>

      <Card>
        <p className="font-semibold text-droply-espresso mb-3">Business profile</p>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-droply-espresso mb-1">Bakery name</label>
            <Input value={shop.shop_name} onChange={(e) => setShop({ ...shop, shop_name: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-droply-espresso mb-1">Storefront URL</label>
            <p className="text-sm text-droply-muted">/shop/{shop.slug}</p>
          </div>

          <div className="border-t border-droply-border pt-4">
            <p className="text-sm font-semibold text-droply-espresso mb-1">Order confirmation email</p>
            <p className="text-xs text-droply-muted mb-3">
              Use {"{customer_name}"}, {"{shop_name}"}, {"{total}"}, and {"{payment_instructions}"} — they'll be filled in automatically.
            </p>
            <label className="block text-xs font-medium text-droply-brown mb-1">Subject line</label>
            <input
              value={shop.confirmation_email_subject}
              onChange={(e) => setShop({ ...shop, confirmation_email_subject: e.target.value })}
              className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm mb-3"
            />
            <label className="block text-xs font-medium text-droply-brown mb-1">Message</label>
            <textarea
              value={shop.confirmation_email_message}
              onChange={(e) => setShop({ ...shop, confirmation_email_message: e.target.value })}
              rows={4}
              className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div className="border-t border-droply-border pt-4">
            <label className="block text-xs font-medium text-droply-brown mb-1">Message shown when a drop is closed or sold out</label>
            <textarea
              value={shop.closed_message}
              onChange={(e) => setShop({ ...shop, closed_message: e.target.value })}
              rows={2}
              className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm"
            />
          </div>

          {saved && <p className="text-droply-success text-sm">Saved!</p>}
          <Button disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
        </form>
      </Card>

      <p className="text-droply-muted text-sm">
        Payment methods, pickup, and delivery details are managed on the{" "}
        <a href="/dashboard/store" className="text-droply-pink underline">Storefront</a> tab.
      </p>

      {showCancelModal && <CancelFlowModal onClose={() => setShowCancelModal(false)} />}
    </div>
  );
}
