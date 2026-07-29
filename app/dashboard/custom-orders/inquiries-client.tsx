"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-browser";
import { InquiryStatus, formatCents } from "@/lib/types";

type Inquiry = {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  event_date: string | null;
  message: string;
  status: InquiryStatus;
  quoted_price_cents: number | null;
  baker_notes: string | null;
  created_at: string;
  products: { name: string } | null;
};

const STATUS_LABELS: Record<InquiryStatus, string> = {
  new: "New", quoted: "Quoted", deposit_requested: "Deposit requested", confirmed: "Confirmed", closed: "Closed",
};
const STATUS_STYLES: Record<InquiryStatus, string> = {
  new: "bg-droply-warningBg text-droply-warning",
  quoted: "bg-droply-lightPink text-droply-espresso",
  deposit_requested: "bg-droply-lightPink text-droply-pink",
  confirmed: "bg-droply-successBg text-droply-success",
  closed: "bg-stone-100 text-stone-500",
};
const NEXT_STATUS: Partial<Record<InquiryStatus, InquiryStatus>> = {
  new: "quoted", quoted: "deposit_requested", deposit_requested: "confirmed",
};

export default function InquiriesClient({ initialInquiries }: { initialInquiries: Inquiry[] }) {
  const supabase = createClient();
  const [inquiries, setInquiries] = useState(initialInquiries);
  const [updating, setUpdating] = useState<string | null>(null);
  const [quoteDraft, setQuoteDraft] = useState<Record<string, string>>({});

  async function updateStatus(id: string, status: InquiryStatus, quotedPriceCents?: number) {
    setUpdating(id);
    const payload: any = { status };
    if (quotedPriceCents != null) payload.quoted_price_cents = quotedPriceCents;
    const { error } = await supabase.from("inquiries").update(payload).eq("id", id);
    if (!error) setInquiries((qs) => qs.map((q) => (q.id === id ? { ...q, status, ...(quotedPriceCents != null ? { quoted_price_cents: quotedPriceCents } : {}) } : q)));
    setUpdating(null);
  }

  async function closeInquiry(id: string) {
    setUpdating(id);
    const { error } = await supabase.from("inquiries").update({ status: "closed" }).eq("id", id);
    if (!error) setInquiries((qs) => qs.map((q) => (q.id === id ? { ...q, status: "closed" as InquiryStatus } : q)));
    setUpdating(null);
  }

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-1">Custom Orders</h1>
      <p className="text-droply-brown mb-6">
        Requests for custom cakes, events, or anything outside your regular menu — from first message through quote, deposit, and confirmation.
      </p>

      {inquiries.length === 0 ? (
        <div className="bg-white rounded-panel border border-droply-border p-8 text-center">
          <p className="text-droply-espresso font-semibold">No custom order requests yet</p>
          <p className="text-droply-muted text-sm mt-1">
            Mark a menu item as a custom inquiry, and requests will show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {inquiries.map((q) => (
            <div key={q.id} className="bg-white rounded-panel border border-droply-border p-5 shadow-soft">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-semibold text-droply-espresso">{q.customer_name}</p>
                  <p className="text-droply-muted text-xs">
                    {q.customer_email}{q.customer_phone ? ` · ${q.customer_phone}` : ""}
                    {q.event_date ? ` · Event date: ${q.event_date}` : ""}
                    {q.products?.name ? ` · Re: ${q.products.name}` : ""}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_STYLES[q.status]}`}>
                  {STATUS_LABELS[q.status]}
                </span>
              </div>
              <p className="text-sm text-droply-espresso bg-droply-cream rounded-xl p-3 mb-3">{q.message}</p>
              {q.quoted_price_cents != null && (
                <p className="text-sm text-droply-espresso font-medium mb-3">Quoted: {formatCents(q.quoted_price_cents)}</p>
              )}

              {q.status === "new" && (
                <div className="flex gap-2 mb-3">
                  <input
                    type="number" step="0.01" min="0" placeholder="Quote amount (USD)"
                    value={quoteDraft[q.id] ?? ""}
                    onChange={(e) => setQuoteDraft((d) => ({ ...d, [q.id]: e.target.value }))}
                    className="border border-droply-border rounded-xl px-3 py-1.5 text-xs w-40"
                  />
                  <button
                    onClick={() => updateStatus(q.id, "quoted", Math.round(parseFloat(quoteDraft[q.id] || "0") * 100))}
                    disabled={updating === q.id || !quoteDraft[q.id]}
                    className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-droply-pink text-white disabled:opacity-50"
                  >
                    Send quote
                  </button>
                </div>
              )}

              <div className="flex gap-2">
                {NEXT_STATUS[q.status] && q.status !== "new" && (
                  <button
                    onClick={() => updateStatus(q.id, NEXT_STATUS[q.status]!)}
                    disabled={updating === q.id}
                    className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-droply-border text-droply-espresso disabled:opacity-50"
                  >
                    Mark as {STATUS_LABELS[NEXT_STATUS[q.status]!]}
                  </button>
                )}
                {q.status !== "closed" && (
                  <button onClick={() => closeInquiry(q.id)} disabled={updating === q.id} className="text-xs font-semibold px-3 py-1.5 rounded-xl text-droply-muted disabled:opacity-50">
                    Close
                  </button>
                )}
                <a href={`mailto:${q.customer_email}`} className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-droply-border text-droply-espresso ml-auto">
                  Reply by email
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
