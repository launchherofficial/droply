"use client";
import { useState } from "react";

export default function InquiryForm({
  shopId,
  productId,
  accentColor
}: {
  shopId: string;
  productId: string | null;
  accentColor: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const res = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopId, productId, customerName: name, customerEmail: email, customerPhone: phone, message })
    });
    if (res.ok) {
      setSent(true);
    } else {
      const data = await res.json();
      setError(data.error ?? "Something went wrong. Please try again.");
    }
    setSubmitting(false);
  }

  if (sent) {
    return <p className="text-sm text-droply-success font-medium">Your request has been sent! The baker will get back to you directly.</p>;
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={{ background: accentColor }} className="text-white text-xs font-semibold px-3 py-2 rounded-xl">
        Inquire
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 space-y-2 border-t border-droply-border pt-3">
      <input required placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />
      <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />
      <input placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />
      <textarea required placeholder="Tell them what you're looking for, occasion, date needed, servings, design ideas..." value={message} onChange={(e) => setMessage(e.target.value)} rows={3} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />
      {error && <p className="text-red-600 text-xs">{error}</p>}
      <div className="flex gap-2">
        <button disabled={submitting} style={{ background: accentColor }} className="text-white text-xs font-semibold px-4 py-2 rounded-xl disabled:opacity-50">
          {submitting ? "Sending..." : "Send request"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-droply-muted">Cancel</button>
      </div>
    </form>
  );
}
