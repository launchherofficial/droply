"use client";
import { useState } from "react";

const REASONS = ["It's too expensive", "I'm not using it enough", "Missing a feature I need", "Switching to a different tool", "Other"];
type Step = "reason" | "offer" | "confirm";

export default function CancelFlowModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>("reason");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function submitReason() {
    if (!reason) return;
    setStep("offer");
  }

  async function acceptOffer() {
    setLoading(true);
    setError("");
    const res = await fetch("/api/stripe/apply-retention", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    });
    const data = await res.json();
    if (res.ok) window.location.reload();
    else setError(data.error ?? "Couldn't apply the offer. Please try again.");
    setLoading(false);
  }

  async function confirmCancel() {
    setLoading(true);
    setError("");
    const res = await fetch("/api/stripe/cancel-subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    });
    const data = await res.json();
    if (res.ok) window.location.reload();
    else setError(data.error ?? "Couldn't cancel. Please try again.");
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 bg-droply-espresso/40 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-panel border border-droply-border p-7 max-w-sm w-full">
        {step === "reason" && (
          <>
            <p className="font-serif text-lg font-bold text-droply-espresso mb-1">Sorry to see you go</p>
            <p className="text-droply-brown text-sm mb-4">Mind telling us why you're canceling? It helps us improve Droply.</p>
            <div className="space-y-2 mb-5">
              {REASONS.map((r) => (
                <label key={r} className={`flex items-center gap-2 text-sm px-3 py-2 rounded-xl border cursor-pointer ${reason === r ? "border-droply-pink bg-droply-lightPink" : "border-droply-border"}`}>
                  <input type="radio" name="reason" value={r} checked={reason === r} onChange={(e) => setReason(e.target.value)} />
                  {r}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 border border-droply-border text-droply-espresso font-semibold text-sm py-2.5 rounded-xl">Never mind</button>
              <button onClick={submitReason} disabled={!reason} className="flex-1 bg-droply-pink text-white font-semibold text-sm py-2.5 rounded-xl disabled:opacity-50">Continue</button>
            </div>
          </>
        )}
        {step === "offer" && (
          <>
            <p className="font-serif text-lg font-bold text-droply-espresso mb-1">Before you go, 50% off next month?</p>
            <p className="text-droply-brown text-sm mb-5">We'd love to keep you around. Stay subscribed and we'll take 50% off your next month, no strings attached.</p>
            {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
            <div className="flex flex-col gap-2">
              <button onClick={acceptOffer} disabled={loading} className="bg-droply-pink text-white font-semibold text-sm py-2.5 rounded-xl disabled:opacity-50">
                {loading ? "Applying..." : "Yes, keep my plan with 50% off"}
              </button>
              <button onClick={() => setStep("confirm")} disabled={loading} className="text-droply-brown text-sm font-medium py-2">No thanks, continue canceling</button>
            </div>
          </>
        )}
        {step === "confirm" && (
          <>
            <p className="font-serif text-lg font-bold text-droply-espresso mb-1">Cancel your plan?</p>
            <p className="text-droply-brown text-sm mb-5">Your plan will stay active until the end of your current billing period, then it won't renew.</p>
            {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 border border-droply-border text-droply-espresso font-semibold text-sm py-2.5 rounded-xl">Keep my plan</button>
              <button onClick={confirmCancel} disabled={loading} className="flex-1 bg-red-500 text-white font-semibold text-sm py-2.5 rounded-xl disabled:opacity-50">
                {loading ? "Canceling..." : "Confirm cancel"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
