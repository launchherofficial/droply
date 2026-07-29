"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";
import DroplyLogo from "@/components/logo";
import { Input } from "@/components/form-fields";

function slugify(text: string) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPlan = searchParams.get("plan") === "growth" ? "growth" : "starter";

  const supabase = createClient();
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [plan, setPlan] = useState<"starter" | "growth">(initialPlan);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });

    if (authError || !authData.user) {
      setError(authError?.message ?? "Something went wrong. Try again.");
      setLoading(false);
      return;
    }

    if (!authData.session) {
      setNeedsEmailConfirm(true);
      setLoading(false);
      return;
    }

    const slug = `${slugify(shopName)}-${authData.user.id.slice(0, 6)}`;

    const { error: shopError } = await supabase.from("shops").insert({
      user_id: authData.user.id,
      shop_name: shopName,
      slug,
      plan,
    });

    if (shopError) {
      setError(shopError.message);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      console.warn("Stripe checkout unavailable:", data.error);
    } catch (e) {
      console.warn("Stripe checkout request failed:", e);
    }

    router.push("/dashboard");
  }

  if (needsEmailConfirm) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6 bg-droply-cream">
        <div className="bg-white rounded-panel border border-droply-border p-8 w-full max-w-md text-center space-y-3">
          <Link href="/" className="inline-block"><DroplyLogo size={26} /></Link>
          <h1 className="text-2xl font-bold text-droply-espresso">Check your email</h1>
          <p className="text-droply-brown text-sm">
            We sent a confirmation link to <strong>{email}</strong>. Click it to activate your account, then come back and log in.
          </p>
          <p className="text-droply-muted text-xs">
            Testing locally? Make sure this app is still running when you click the link, or the confirmation page won't load.
          </p>
          <Link href="/login" className="inline-block bg-droply-pink text-white px-5 py-2 rounded-xl font-semibold hover:bg-droply-pinkHover">
            Go to log in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 bg-droply-cream">
      <form onSubmit={handleSignup} className="bg-white rounded-panel border border-droply-border p-8 w-full max-w-md space-y-4">
        <Link href="/" className="inline-block"><DroplyLogo size={26} /></Link>
        <h1 className="text-2xl font-bold text-droply-espresso">Start your free trial</h1>
        <p className="text-droply-brown text-sm">2 days free, then billed monthly. Cancel anytime.</p>

        <div>
          <label className="block text-sm font-medium text-droply-espresso mb-1">Bakery name</label>
          <Input required value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="Sweet Crumbs Bakery" />
        </div>
        <div>
          <label className="block text-sm font-medium text-droply-espresso mb-1">Email</label>
          <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-droply-espresso mb-1">Password</label>
          <div className="relative">
            <Input required type={showPassword ? "text" : "password"} minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="pr-9" />
            <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-droply-muted" aria-label="Toggle password visibility">
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-droply-espresso mb-2">Plan</label>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setPlan("starter")} className={`border rounded-xl p-3 text-left ${plan === "starter" ? "border-droply-pink bg-droply-lightPink" : "border-droply-border"}`}>
              <p className="font-semibold text-droply-espresso text-sm">Starter</p>
              <p className="text-droply-muted text-xs">$15/mo</p>
            </button>
            <button type="button" onClick={() => setPlan("growth")} className={`border rounded-xl p-3 text-left ${plan === "growth" ? "border-droply-pink bg-droply-lightPink" : "border-droply-border"}`}>
              <p className="font-semibold text-droply-espresso text-sm">Growth</p>
              <p className="text-droply-muted text-xs">$29/mo</p>
            </button>
          </div>
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button disabled={loading} className="w-full bg-droply-pink text-white py-2.5 rounded-xl font-semibold hover:bg-droply-pinkHover disabled:opacity-50">
          {loading ? "Creating your shop..." : "Start for free"}
        </button>
      </form>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
