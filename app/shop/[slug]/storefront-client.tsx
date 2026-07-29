"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase-browser";
import { Shop, Product, Drop, PickupSlot, formatCents } from "@/lib/types";
import DroplyLogo from "@/components/logo";
import InquiryForm from "@/components/inquiry-form";

type CartBoxSelection = { productId: string; name: string; quantity: number };
type CartLine = { product: Product; quantity: number; boxSelections?: CartBoxSelection[] };

function generateTimeOptions(start: string | null, end: string | null): string[] {
  if (!start || !end) return [];
  const parse = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + (m || 0);
  };
  const format = (mins: number) => {
    let h = Math.floor(mins / 60);
    const m = mins % 60;
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m.toString().padStart(2, "0")} ${ampm}`;
  };
  const startMin = parse(start);
  const endMin = parse(end);
  if (isNaN(startMin) || isNaN(endMin) || endMin <= startMin) return [];
  const options: string[] = [];
  for (let t = startMin; t < endMin; t += 30) options.push(format(t));
  return options;
}

function useCountdown(target: string | null) {
  const [remaining, setRemaining] = useState<string>("");
  useEffect(() => {
    if (!target) return;
    const tick = () => {
      const diff = new Date(target).getTime() - Date.now();
      if (diff <= 0) { setRemaining(""); return; }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      setRemaining(days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${mins}m` : `${mins}m`);
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [target]);
  return remaining;
}

export default function StorefrontClient({
  shop, products, boxOptionsByProduct, openDrop, closedDrop, upcomingDrop, isPreview = false,
}: {
  shop: Shop;
  products: Product[];
  boxOptionsByProduct: Record<string, any[]>;
  openDrop: (Drop & { pickup_slots: PickupSlot[] }) | null;
  closedDrop: Drop | null;
  upcomingDrop: Drop | null;
  isPreview?: boolean;
}) {
  const supabase = createClient();
  const accent = shop.primary_color || "#F65B83";
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [showCheckout, setShowCheckout] = useState(false);
  const [submitted, setSubmitted] = useState<{ total: number; method: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [boxBuilderFor, setBoxBuilderFor] = useState<string | null>(null);
  const [boxDraft, setBoxDraft] = useState<Record<string, number>>({});

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState<"pickup" | "delivery">(shop.offers_pickup ? "pickup" : "delivery");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [pickupSlotId, setPickupSlotId] = useState("");
  const [notes, setNotes] = useState("");
  const [allergenNotes, setAllergenNotes] = useState("");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");

  const [waitlistName, setWaitlistName] = useState("");
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistJoined, setWaitlistJoined] = useState(false);
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);

  const countdown = useCountdown(upcomingDrop?.preorder_opens_at ?? null);
  const orderingBlocked = (!openDrop && !!closedDrop) || (!openDrop && !!upcomingDrop);

  function isSoldOut(p: Product) { return p.quantity_limit != null && p.quantity_sold >= p.quantity_limit; }
  function remainingStock(p: Product) { return p.quantity_limit != null ? Math.max(0, p.quantity_limit - p.quantity_sold) : null; }

  function updateSimpleQty(productId: string, qty: number) {
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[productId];
      else { const product = products.find((p) => p.id === productId)!; next[productId] = { product, quantity: qty }; }
      return next;
    });
  }

  function openBoxBuilder(product: Product) {
    setBoxBuilderFor(product.id);
    const existing = cart[product.id]?.boxSelections;
    if (existing) {
      const draft: Record<string, number> = {};
      for (const s of existing) draft[s.productId] = s.quantity;
      setBoxDraft(draft);
    } else setBoxDraft({});
  }

  function confirmBox(product: Product) {
    const total = Object.values(boxDraft).reduce((s, q) => s + q, 0);
    if (total !== product.box_slot_count) {
      setError(`Please select exactly ${product.box_slot_count} items for this box (you picked ${total}).`);
      return;
    }
    setError("");
    const options = boxOptionsByProduct[product.id] ?? [];
    const selections: CartBoxSelection[] = Object.entries(boxDraft)
      .filter(([, qty]) => qty > 0)
      .map(([includedId, qty]) => {
        const opt = options.find((o) => o.included_product_id === includedId);
        return { productId: includedId, name: opt?.products?.name ?? "Item", quantity: qty };
      });
    setCart((c) => ({ ...c, [product.id]: { product, quantity: 1, boxSelections: selections } }));
    setBoxBuilderFor(null);
  }

  const cartLines = Object.values(cart);
  const deliveryFee = fulfillmentType === "delivery" ? (shop.delivery_fee_cents || 0) : 0;
  const totalCents = cartLines.reduce((sum, l) => sum + l.product.price_cents * l.quantity, 0) + deliveryFee;

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopId: shop.id,
        dropId: openDrop?.id ?? null,
        pickupSlotId: pickupSlotId || null,
        customerName, customerEmail, customerPhone,
        fulfillmentType,
        deliveryAddress: fulfillmentType === "delivery" ? deliveryAddress : null,
        pickupTime: shop.allow_pickup_time_choice ? pickupTime : null,
        notes, allergenNotes, selectedPaymentMethod,
        items: cartLines.map((l) => ({
          productId: l.product.id, name: l.product.name, unitPriceCents: l.product.price_cents,
          quantity: l.quantity, boxSelections: l.boxSelections,
        })),
        totalCents,
      }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Something went wrong. Please try again."); setSubmitting(false); return; }
    setSubmitted({ total: totalCents, method: selectedPaymentMethod });
    setSubmitting(false);
  }

  async function handleJoinWaitlist(e: React.FormEvent) {
    e.preventDefault();
    setWaitlistSubmitting(true);
    const { error } = await supabase.from("waitlist_entries").insert({
      shop_id: shop.id, drop_id: closedDrop?.id ?? upcomingDrop?.id ?? null,
      customer_name: waitlistName, customer_email: waitlistEmail,
    });
    if (!error) setWaitlistJoined(true);
    setWaitlistSubmitting(false);
  }

  const paymentMethods = [
    shop.etransfer_email ? `E-transfer: ${shop.etransfer_email}` : null,
    shop.venmo_handle ? `Venmo: ${shop.venmo_handle}` : null,
    shop.cashapp_handle ? `Cash App: ${shop.cashapp_handle}` : null,
    shop.paypal_handle ? `PayPal: ${shop.paypal_handle}` : null,
    shop.other_payment_notes || null,
  ].filter(Boolean) as string[];

  const methodInstruction: Record<string, string | null> = {
    etransfer: shop.etransfer_email ? `E-transfer: ${shop.etransfer_email}` : null,
    venmo: shop.venmo_handle ? `Venmo: ${shop.venmo_handle}` : null,
    cashapp: shop.cashapp_handle ? `Cash App: ${shop.cashapp_handle}` : null,
    paypal: shop.paypal_handle ? `PayPal: ${shop.paypal_handle}` : null,
    cash: "Pay with cash at pickup.",
  };

  if (submitted) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6 bg-droply-cream">
        <div className="bg-white rounded-panel border border-droply-border p-8 max-w-md text-center">
          <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-3">Your order has been sent.</h1>
          <p className="text-droply-brown mb-4">Please send payment using the bakery's payment instructions below. Your order is not confirmed as paid until the baker marks it paid.</p>
          <p className="font-semibold text-droply-espresso mb-2">Total: {formatCents(submitted.total)}</p>
          <div className="text-left bg-droply-cream rounded-xl p-4 text-sm space-y-1">
            {methodInstruction[submitted.method] ? <p>{methodInstruction[submitted.method]}</p> : paymentMethods.length > 0 ? paymentMethods.map((m) => <p key={m}>{m}</p>) : <p className="text-droply-muted">The baker will reach out with payment details.</p>}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-droply-cream">
      {isPreview && (
        <div className="bg-droply-warningBg text-droply-warning text-center text-sm font-semibold py-2">
          Preview mode — this storefront is not published yet. Customers can't see this.
        </div>
      )}
      <header className="bg-white border-b border-droply-border px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          {shop.logo_url ? <img src={shop.logo_url} className="w-9 h-9 rounded-full object-cover" alt="" /> : <div className="w-9 h-9 rounded-full bg-droply-lightPink" />}
          <span className="font-serif font-bold text-lg text-droply-espresso">{shop.shop_name}</span>
        </div>
        <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-droply-brown">
          <button onClick={() => document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" })} className="hover:text-droply-espresso">Menu</button>
          {(shop.offers_pickup || shop.offers_delivery) && (
            <button onClick={() => document.getElementById("pickup-info")?.scrollIntoView({ behavior: "smooth" })} className="hover:text-droply-espresso">Pickup & Delivery</button>
          )}
          {shop.faqs && shop.faqs.length > 0 && (
            <button onClick={() => document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" })} className="hover:text-droply-espresso">FAQ</button>
          )}
        </nav>
      </header>

      <div className="px-6 py-14 max-w-3xl mx-auto text-center">
        {openDrop && <div className="inline-block bg-droply-lightPink text-droply-espresso text-sm font-medium px-4 py-2 rounded-full mb-4">Preorders open — pickup {openDrop.pickup_date}</div>}
        {!openDrop && upcomingDrop && countdown && <div className="inline-block bg-droply-lightPink text-droply-espresso text-sm font-medium px-4 py-2 rounded-full mb-4">{upcomingDrop.name} opens in {countdown}</div>}
        {orderingBlocked && !upcomingDrop && <div className="inline-block bg-droply-warningBg text-droply-warning text-sm font-medium px-4 py-2 rounded-full mb-4">This drop has sold out</div>}
        <h1 className="font-serif text-4xl font-bold text-droply-espresso mb-3 leading-tight">{shop.hero_headline}</h1>
        <p className="text-droply-brown mb-7 max-w-lg mx-auto">{shop.hero_subheadline}</p>
        <div className="flex justify-center gap-3">
          <button onClick={() => document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" })} style={{ background: accent }} className="text-white text-sm font-semibold px-6 py-3 rounded-xl">{shop.button_text}</button>
          {shop.secondary_button_enabled && <button className="border border-droply-border text-droply-espresso text-sm font-semibold px-6 py-3 rounded-xl">{shop.secondary_button_text}</button>}
        </div>
      </div>

      {/* Notice banner when no drop is open — menu still shows below, browsing is never blocked */}
      {orderingBlocked && (
        <div className="max-w-md mx-auto px-6 pb-6">
          <div className="bg-white border border-droply-border rounded-panel p-5 text-center">
            <p className="text-droply-brown text-sm mb-3">{upcomingDrop ? "Preorders aren't open yet — join the waitlist to be notified." : (shop.closed_message || "Preorders aren't currently open. You can still browse the menu below.")}</p>
            {(closedDrop?.waitlist_enabled || upcomingDrop) && (waitlistJoined ? (
              <p className="text-droply-success text-sm font-medium">You're on the waitlist!</p>
            ) : (
              <form onSubmit={handleJoinWaitlist} className="flex flex-col gap-2">
                <input required placeholder="Your name" value={waitlistName} onChange={(e) => setWaitlistName(e.target.value)} className="border border-droply-border rounded-xl px-3 py-2 text-sm" />
                <input required type="email" placeholder="Your email" value={waitlistEmail} onChange={(e) => setWaitlistEmail(e.target.value)} className="border border-droply-border rounded-xl px-3 py-2 text-sm" />
                <button disabled={waitlistSubmitting} style={{ background: accent }} className="text-white px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50">{waitlistSubmitting ? "Joining..." : "Join waitlist"}</button>
              </form>
            ))}
          </div>
        </div>
      )}

      {!showCheckout ? (
        <div id="menu" className="max-w-3xl mx-auto px-6 pb-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            {products.length === 0 && <p className="text-droply-muted col-span-2 text-center">No products available right now.</p>}
            {products.map((p) => {
              const soldOut = isSoldOut(p);
              const remaining = remainingStock(p);
              const inCart = cart[p.id];
              return (
                <div key={p.id} className="bg-white rounded-panel border border-droply-border overflow-hidden shadow-soft">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="w-full h-36 object-cover" />
                  ) : (
                    <div className="w-full h-36 bg-droply-lightPink" />
                  )}
                  <div className="p-4">
                    <div className="flex gap-4 items-start">
                      <div className="flex-1">
                        <p className="font-semibold text-droply-espresso">
                          {p.name}{" "}
                          {p.is_box && <span className="text-[10px] bg-droply-lightPink text-droply-pink font-semibold px-1.5 py-0.5 rounded-full ml-1">BOX OF {p.box_slot_count}</span>}
                          {p.is_inquiry && <span className="text-[10px] bg-droply-lightPink text-droply-pink font-semibold px-1.5 py-0.5 rounded-full ml-1">CUSTOM</span>}
                        </p>
                        {p.description && <p className="text-droply-muted text-xs mt-0.5">{p.description}</p>}
                        {!p.is_inquiry && <p className="text-base font-bold mt-1.5" style={{ color: accent }}>{formatCents(p.price_cents)}</p>}
                        {p.is_inquiry ? (
                          <p className="text-xs text-droply-muted mt-1">Custom pricing, request a quote</p>
                        ) : soldOut ? (
                          <p className="text-xs text-red-500 font-semibold mt-1">Sold out</p>
                        ) : remaining !== null ? (
                          <p className="text-xs text-droply-muted mt-1">{remaining} left</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-3">
                      {p.is_inquiry ? (
                        <InquiryForm shopId={shop.id} productId={p.id} accentColor={accent} />
                      ) : !openDrop ? (
                        <p className="text-xs text-droply-muted italic">Not currently orderable</p>
                      ) : !soldOut && !p.is_box ? (
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => updateSimpleQty(p.id, (inCart?.quantity ?? 0) - 1)} className="w-8 h-8 rounded-full border border-droply-border text-droply-brown">-</button>
                          <span className="w-6 text-center text-sm font-medium">{inCart?.quantity ?? 0}</span>
                          <button onClick={() => updateSimpleQty(p.id, (inCart?.quantity ?? 0) + 1)} className="w-8 h-8 rounded-full border border-droply-border text-droply-brown">+</button>
                        </div>
                      ) : !soldOut && p.is_box ? (
                        <button onClick={() => openBoxBuilder(p)} style={{ background: inCart ? undefined : accent }} className={`w-full text-xs font-semibold px-3 py-2.5 rounded-xl ${inCart ? "border border-droply-border text-droply-espresso" : "text-white"}`}>
                          {inCart ? "Edit box" : "Build box"}
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {boxBuilderFor === p.id && (
                    <div className="mt-3 border-t border-droply-border pt-3">
                      <p className="text-xs font-medium text-droply-espresso mb-2">Pick {p.box_slot_count} items ({Object.values(boxDraft).reduce((s, q) => s + q, 0)}/{p.box_slot_count} selected)</p>
                      <div className="space-y-2 mb-3">
                        {(boxOptionsByProduct[p.id] ?? []).map((opt) => {
                          const included = opt.products;
                          const includedRemaining = included?.quantity_limit != null ? included.quantity_limit - included.quantity_sold : null;
                          const cap = Math.min(opt.max_quantity, includedRemaining ?? opt.max_quantity);
                          return (
                            <div key={opt.included_product_id} className="flex justify-between items-center text-xs">
                              <span className="text-droply-espresso">{included?.name}</span>
                              <select value={boxDraft[opt.included_product_id] ?? 0} onChange={(e) => setBoxDraft((bd) => ({ ...bd, [opt.included_product_id]: parseInt(e.target.value) }))} className="border border-droply-border rounded-lg px-2 py-1">
                                {Array.from({ length: cap + 1 }, (_, i) => i).map((n) => (<option key={n} value={n}>{n}</option>))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                      {error && <p className="text-red-600 text-xs mb-2">{error}</p>}
                      <div className="flex gap-2">
                        <button onClick={() => confirmBox(p)} style={{ background: accent }} className="text-white text-xs font-semibold px-3 py-1.5 rounded-xl">Add to cart</button>
                        <button onClick={() => setBoxBuilderFor(null)} className="text-xs text-droply-muted">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {(shop.offers_pickup || shop.offers_delivery) && (
            <div id="pickup-info" className="bg-white rounded-panel border border-droply-border p-4 mb-8">
              <p className="font-semibold text-droply-espresso text-sm mb-2">Pickup & Delivery</p>
              {shop.offers_pickup && (
                <div className="mb-2">
                  <p className="text-xs font-medium text-droply-espresso">Pickup</p>
                  <p className="text-xs text-droply-brown">{shop.pickup_address || "Address will be shared after ordering"}</p>
                  <p className="text-xs text-droply-brown">{shop.pickup_day} · {shop.pickup_window_start}–{shop.pickup_window_end}</p>
                  {shop.pickup_instructions && <p className="text-xs text-droply-muted mt-1">{shop.pickup_instructions}</p>}
                </div>
              )}
              {shop.offers_delivery && (
                <div>
                  <p className="text-xs font-medium text-droply-espresso">Delivery</p>
                  <p className="text-xs text-droply-brown">{shop.delivery_notes || "Delivery details shared after ordering"}</p>
                  {(shop.delivery_fee_cents ?? 0) > 0 && <p className="text-xs text-droply-muted">Delivery fee: {formatCents(shop.delivery_fee_cents)}</p>}
                </div>
              )}
            </div>
          )}

          {shop.faqs && shop.faqs.length > 0 && (
            <div id="faq" className="bg-white rounded-panel border border-droply-border p-4 mb-8">
              <p className="font-semibold text-droply-espresso text-sm mb-2">FAQ</p>
              {shop.faqs.map((f) => (<div key={f.id} className="mb-2"><p className="text-xs font-medium text-droply-espresso">{f.question}</p><p className="text-xs text-droply-muted">{f.answer}</p></div>))}
            </div>
          )}

          {cartLines.length > 0 && (
            <div className="sticky bottom-4 bg-white border border-droply-border rounded-panel p-4 flex justify-between items-center shadow-panel">
              <p className="font-semibold text-droply-espresso">{cartLines.reduce((s, l) => s + l.quantity, 0)} items · {formatCents(cartLines.reduce((s, l) => s + l.product.price_cents * l.quantity, 0))}</p>
              <button onClick={() => setShowCheckout(true)} style={{ background: accent }} className="text-white px-5 py-2 rounded-xl font-semibold">Checkout</button>
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-md mx-auto px-6 pb-14">
          <form onSubmit={handleSubmitOrder} className="bg-white rounded-panel border border-droply-border p-6 space-y-4">
            <button type="button" onClick={() => setShowCheckout(false)} className="text-sm text-droply-muted">← Back to menu</button>
            <h2 className="font-serif text-xl font-bold text-droply-espresso">Your order</h2>

            <ul className="text-sm text-droply-espresso space-y-1 border-b border-droply-border pb-3">
              {cartLines.map((l) => (
                <li key={l.product.id}>
                  <div className="flex justify-between"><span>{l.quantity}x {l.product.name}</span><span>{formatCents(l.product.price_cents * l.quantity)}</span></div>
                  {l.boxSelections && <p className="text-xs text-droply-muted pl-3">{l.boxSelections.map((s) => `${s.quantity}x ${s.name}`).join(", ")}</p>}
                </li>
              ))}
              {deliveryFee > 0 && <li className="flex justify-between"><span>Delivery fee</span><span>{formatCents(deliveryFee)}</span></li>}
              <li className="flex justify-between font-semibold pt-1"><span>Total</span><span>{formatCents(totalCents)}</span></li>
            </ul>

            <input required placeholder="Your name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />
            <input required type="email" placeholder="Email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />
            <input placeholder="Phone (optional)" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />

            {shop.offers_pickup && shop.offers_delivery && (
              <div>
                <p className="text-sm font-medium text-droply-espresso mb-2">Pickup or delivery?</p>
                <div className="flex gap-2">
                  <label className={`flex-1 text-center text-sm border rounded-xl px-3 py-2 cursor-pointer ${fulfillmentType === "pickup" ? "border-droply-pink bg-droply-lightPink" : "border-droply-border"}`}>
                    <input type="radio" className="hidden" checked={fulfillmentType === "pickup"} onChange={() => setFulfillmentType("pickup")} /> Pickup
                  </label>
                  <label className={`flex-1 text-center text-sm border rounded-xl px-3 py-2 cursor-pointer ${fulfillmentType === "delivery" ? "border-droply-pink bg-droply-lightPink" : "border-droply-border"}`}>
                    <input type="radio" className="hidden" checked={fulfillmentType === "delivery"} onChange={() => setFulfillmentType("delivery")} /> Delivery
                  </label>
                </div>
              </div>
            )}

            {fulfillmentType === "delivery" ? (
              <textarea required placeholder="Delivery address" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} rows={2} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />
            ) : (
              <>
                {openDrop?.uses_multiple_slots && openDrop.pickup_slots?.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-droply-brown mb-1">Pickup slot</label>
                    <select required value={pickupSlotId} onChange={(e) => setPickupSlotId(e.target.value)} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm">
                      <option value="" disabled>Choose a pickup slot</option>
                      {openDrop.pickup_slots.map((slot) => {
                        const full = slot.max_orders != null && slot.order_count >= slot.max_orders;
                        return <option key={slot.id} value={slot.id} disabled={full}>{slot.pickup_date} · {slot.start_time}–{slot.end_time} {full ? "(Full)" : ""}</option>;
                      })}
                    </select>
                  </div>
                )}
                {!openDrop?.uses_multiple_slots && shop.allow_pickup_time_choice && (() => {
                  const timeOptions = generateTimeOptions(shop.pickup_window_start, shop.pickup_window_end);
                  return timeOptions.length > 0 ? (
                    <select required value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm">
                      <option value="" disabled>Choose a pickup time</option>
                      {timeOptions.map((t) => (<option key={t} value={t}>{t}</option>))}
                    </select>
                  ) : null;
                })()}
              </>
            )}

            <textarea placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />
            <textarea placeholder="Allergen notes" value={allergenNotes} onChange={(e) => setAllergenNotes(e.target.value)} rows={2} className="w-full border border-droply-border rounded-xl px-3 py-2 text-sm" />

            <div>
              <p className="text-sm font-medium text-droply-espresso mb-2">How will you pay?</p>
              <div className="space-y-2">
                {shop.etransfer_email && <label className="flex items-center gap-2 text-sm text-droply-espresso border border-droply-border rounded-xl px-3 py-2 cursor-pointer"><input required type="radio" name="pm" value="etransfer" checked={selectedPaymentMethod === "etransfer"} onChange={(e) => setSelectedPaymentMethod(e.target.value)} />E-transfer</label>}
                {shop.venmo_handle && <label className="flex items-center gap-2 text-sm text-droply-espresso border border-droply-border rounded-xl px-3 py-2 cursor-pointer"><input required type="radio" name="pm" value="venmo" checked={selectedPaymentMethod === "venmo"} onChange={(e) => setSelectedPaymentMethod(e.target.value)} />Venmo</label>}
                {shop.cashapp_handle && <label className="flex items-center gap-2 text-sm text-droply-espresso border border-droply-border rounded-xl px-3 py-2 cursor-pointer"><input required type="radio" name="pm" value="cashapp" checked={selectedPaymentMethod === "cashapp"} onChange={(e) => setSelectedPaymentMethod(e.target.value)} />Cash App</label>}
                {shop.paypal_handle && <label className="flex items-center gap-2 text-sm text-droply-espresso border border-droply-border rounded-xl px-3 py-2 cursor-pointer"><input required type="radio" name="pm" value="paypal" checked={selectedPaymentMethod === "paypal"} onChange={(e) => setSelectedPaymentMethod(e.target.value)} />PayPal</label>}
                <label className="flex items-center gap-2 text-sm text-droply-espresso border border-droply-border rounded-xl px-3 py-2 cursor-pointer"><input required type="radio" name="pm" value="cash" checked={selectedPaymentMethod === "cash"} onChange={(e) => setSelectedPaymentMethod(e.target.value)} />Cash</label>
              </div>
            </div>

            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button disabled={submitting} style={{ background: accent }} className="w-full text-white py-2.5 rounded-xl font-semibold disabled:opacity-50">{submitting ? "Placing order..." : "Place order"}</button>
          </form>
        </div>
      )}

      <div className="bg-droply-espresso px-6 py-8 text-center">
        <p className="text-white font-serif font-bold text-lg mb-1">Have a home bakery of your own?</p>
        <p className="text-white/70 text-sm mb-4">Use Droply to start your own free home bakery storefront today.</p>
        <a href="/signup" className="bg-droply-pink text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-droply-pinkHover inline-block">Start for free</a>
      </div>

      <footer className="border-t border-droply-border py-4 text-center bg-white">
        <a href="/" className="text-xs text-droply-muted hover:text-droply-pink inline-flex items-center gap-1">Powered by <DroplyLogo size={14} textClassName="text-xs" /></a>
      </footer>
    </main>
  );
}
