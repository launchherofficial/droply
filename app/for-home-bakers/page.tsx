import Link from "next/link";
import MarketingHeader from "@/components/marketing-header";

const STAN_URL = "https://stan.store/caitscookiesss_227";

export default function ForHomeBakersPage() {
  return (
    <div>
      <MarketingHeader />
      <section className="bg-droply-cream px-6 py-20 text-center">
        <h1 className="font-serif text-4xl font-bold text-droply-espresso mb-3">Extra help for home bakers</h1>
        <p className="text-droply-brown max-w-xl mx-auto mb-8">
          Looking for guides, templates, and extra resources? Browse the home bakery resource store.
        </p>
        <div className="flex justify-center gap-4">
          <a href={STAN_URL} target="_blank" rel="noopener noreferrer" className="bg-droply-pink text-white px-6 py-3 rounded-xl font-semibold hover:bg-droply-pinkHover">
            Visit the Stan storefront
          </a>
          <Link href="/signup" className="bg-white border border-droply-border text-droply-espresso px-6 py-3 rounded-xl font-semibold hover:bg-white/80">
            Start your Droply free trial
          </Link>
        </div>
      </section>
      <footer className="px-6 py-8 bg-droply-espresso text-center text-white/50 text-sm space-y-1">
        <p>© {new Date().getFullYear()} Droply. All rights reserved.</p>
        <p>Built by @caitscookiess</p>
      </footer>
    </div>
  );
}
