import Link from "next/link";
import DroplyLogo from "@/components/logo";

const STEPS = [
  { n: "01", title: "Build your storefront", desc: "Logo, colors, menu, pickup or delivery details, all in a few minutes." },
  { n: "02", title: "Open a preorder drop", desc: "Set your order window and let customers order from your live menu." },
  { n: "03", title: "Track orders & payments", desc: "See who ordered, what they picked, and who's paid at a glance." },
  { n: "04", title: "Know what to bake", desc: "Every drop adds up into a clear list of what to make and how much." },
];

const PILLARS = [
  { title: "One link, not a maze of DMs", desc: "Customers browse your real menu and order themselves, no screenshots of a group chat." },
  { title: "Payments on your terms", desc: "E-transfer, Venmo, cash, or PayPal today. Card payments through a processor on Growth." },
  { title: "Built for how bakers really sell", desc: "Preorder drops, custom cake inquiries, boxes with flavor picks, pickup or delivery." },
];

export default function Home() {
  return (
    <div className="bg-white text-droply-espresso">
      <header className="border-b border-droply-border">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/"><DroplyLogo size={28} /></Link>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-droply-brown">
            <Link href="/pricing" className="hover:text-droply-espresso">Pricing</Link>
            <Link href="/for-home-bakers" className="hover:text-droply-espresso">For Home Bakers</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-droply-brown hover:text-droply-espresso">Log in</Link>
            <Link href="/signup" className="bg-droply-espresso text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:opacity-90">
              Start free
            </Link>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 pt-16 pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7">
          <p className="text-droply-pink text-xs font-bold tracking-widest uppercase mb-4">For home bakers</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold leading-[1.1] mb-5">
            Run your bakery from one link, not a dozen apps.
          </h1>
          <p className="text-droply-brown text-lg leading-relaxed mb-8 max-w-xl">
            A storefront, a preorder system, and an order manager, built specifically for how home bakers actually sell. No ecommerce platform to configure, no DMs to dig through.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/signup" className="bg-droply-pink text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-droply-pinkHover">
              Start your free trial
            </Link>
            <Link href="/pricing" className="text-sm font-semibold text-droply-espresso underline underline-offset-4">
              See pricing
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-droply-cream rounded-panel p-6 border border-droply-border">
            <div className="bg-white rounded-xl border border-droply-border p-4 mb-3">
              <p className="text-xs text-droply-muted mb-1">This week</p>
              <p className="font-serif text-2xl font-bold">24 orders · $612</p>
            </div>
            <div className="bg-white rounded-xl border border-droply-border p-4 mb-3">
              <p className="text-xs text-droply-muted mb-1">Next drop</p>
              <p className="font-semibold text-sm">Saturday pickup, 11am–2pm</p>
            </div>
            <div className="bg-white rounded-xl border border-droply-border p-4">
              <p className="text-xs text-droply-muted mb-1">Unpaid</p>
              <p className="font-semibold text-sm text-droply-warning">4 orders awaiting payment</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-droply-border bg-droply-cream">
        <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          {PILLARS.map((p) => (
            <div key={p.title}>
              <div className="w-8 h-8 rounded-full bg-droply-pink mb-4" />
              <p className="font-serif text-lg font-bold mb-2">{p.title}</p>
              <p className="text-droply-brown text-sm leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="max-w-4xl mx-auto px-6 py-20">
        <h2 className="font-serif text-3xl font-bold text-center mb-14">How it works</h2>
        <div className="space-y-10">
          {STEPS.map((s) => (
            <div key={s.n} className="flex gap-6 items-start border-b border-droply-border pb-10 last:border-0">
              <span className="font-serif text-3xl font-bold text-droply-pink shrink-0 w-14">{s.n}</span>
              <div>
                <p className="font-semibold text-lg mb-1">{s.title}</p>
                <p className="text-droply-brown text-sm leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-droply-espresso">
        <div className="max-w-4xl mx-auto px-6 py-20 text-center">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-white mb-4">
            Your storefront is 10 minutes away.
          </h2>
          <p className="text-white/70 mb-8 max-w-lg mx-auto">
            2-day free trial. No credit card required to start.
          </p>
          <Link href="/signup" className="bg-droply-pink text-white px-7 py-3.5 rounded-xl font-semibold hover:bg-droply-pinkHover inline-block">
            Start your free trial
          </Link>
        </div>
      </section>

      <footer className="px-6 py-8 text-center text-droply-muted text-sm space-y-1 border-t border-droply-border">
        <p>© {new Date().getFullYear()} Droply. All rights reserved.</p>
        <p>Built by @caitscookiess</p>
      </footer>
    </div>
  );
}
