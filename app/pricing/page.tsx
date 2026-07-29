import Link from "next/link";
import MarketingHeader from "@/components/marketing-header";

const STARTER_FEATURES = [
  "Bakery storefront",
  "Up to 15 products",
  "1 active preorder drop at a time",
  "Pickup or delivery",
  "Pickup details & FAQ",
  "Manual payment tracking",
  "Basic order confirmation emails",
  "Customer & allergen notes",
  "Manual sold-out close",
  "Custom order inquiries",
];

const GROWTH_FEATURES = [
  "Everything in Starter",
  "Accept cash or credit card through a payment processor",
  "Unlimited products",
  "Run multiple drops at once",
  "Let customers pick their own pickup time",
  "See exactly what to bake each day",
  "Track every customer's order history",
  "See your sales and best sellers automatically",
  "Drops close themselves when you sell out",
  "Customers can join a waitlist when you're sold out",
  "Deeper storefront customization",
  "Export your orders & customers",
];

const GROWTH_PLUS_FEATURES = [
  "In-person card payments",
  "Automatic paid/unpaid status",
  "Custom domain",
  "Reminder & SMS emails",
  "Advanced analytics & VIP tags",
  "Loyalty rewards for repeat customers",
];

export default function PricingPage() {
  return (
    <div>
      <MarketingHeader />
      <section className="px-6 py-16 bg-droply-cream">
        <div className="max-w-5xl mx-auto text-center mb-12">
          <h1 className="font-serif text-4xl font-bold text-droply-espresso mb-3">Simple pricing for home bakers</h1>
          <p className="text-droply-brown">2-day free trial on Starter or Growth. Cancel anytime.</p>
        </div>

        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-panel border border-droply-border p-7">
            <p className="font-serif text-lg font-bold text-droply-espresso mb-1">Starter</p>
            <p className="text-droply-brown text-xs mb-4">A storefront and order system without DMs.</p>
            <p className="text-2xl font-bold text-droply-espresso mb-4">$15<span className="text-sm font-normal text-droply-muted">/mo</span></p>
            <ul className="space-y-1.5 mb-6 text-xs text-droply-espresso">
              {STARTER_FEATURES.map((f) => (<li key={f} className="flex gap-2"><span className="text-droply-pink">●</span>{f}</li>))}
            </ul>
            <Link href="/signup?plan=starter" className="block text-center bg-droply-espresso text-white py-2.5 rounded-xl font-semibold text-sm hover:opacity-90">
              Start Starter trial
            </Link>
          </div>

          <div className="bg-white rounded-panel border-2 border-droply-pink p-7 relative">
            <span className="absolute -top-3 left-6 bg-droply-pink text-white text-xs font-semibold px-3 py-1 rounded-full">Recommended</span>
            <p className="font-serif text-lg font-bold text-droply-espresso mb-1">Growth</p>
            <p className="text-droply-brown text-xs mb-4">For bakers running consistent drops who want more control.</p>
            <p className="text-2xl font-bold text-droply-espresso mb-4">$29<span className="text-sm font-normal text-droply-muted">/mo</span></p>
            <ul className="space-y-1.5 mb-6 text-xs text-droply-espresso">
              {GROWTH_FEATURES.map((f) => (<li key={f} className="flex gap-2"><span className="text-droply-pink">●</span>{f}</li>))}
            </ul>
            <Link href="/signup?plan=growth" className="block text-center bg-droply-pink text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-droply-pinkHover">
              Start Growth trial
            </Link>
          </div>

          <div className="bg-[#FBF7F3] rounded-panel border border-dashed border-droply-border p-7 opacity-90">
            <div className="flex items-center justify-between mb-1">
              <p className="font-serif text-lg font-bold text-droply-espresso">Growth+</p>
              <span className="bg-droply-border text-droply-brown text-[10px] font-bold px-2 py-1 rounded-full">COMING SOON</span>
            </div>
            <p className="text-droply-brown text-xs mb-4">For bakers ready for advanced tools.</p>
            <p className="text-2xl font-bold text-droply-brown mb-4">$49<span className="text-sm font-normal text-droply-muted">/mo</span></p>
            <ul className="space-y-1.5 mb-6 text-xs text-droply-brown">
              {GROWTH_PLUS_FEATURES.map((f) => (<li key={f} className="flex gap-2"><span className="text-droply-muted">●</span>{f}</li>))}
            </ul>
            <span className="block text-center bg-white border border-droply-border text-droply-brown py-2.5 rounded-xl font-semibold text-sm">
              Join the waitlist
            </span>
          </div>
        </div>

        <p className="max-w-4xl mx-auto text-center text-droply-muted text-sm mt-10">
          Droply subscriptions are billed through Stripe.
        </p>
      </section>
      <footer className="px-6 py-8 bg-droply-espresso text-center text-white/50 text-sm space-y-1">
        <p>© {new Date().getFullYear()} Droply. All rights reserved.</p>
        <p>Built by @caitscookiess</p>
      </footer>
    </div>
  );
}
