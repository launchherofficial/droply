"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";
import DroplyLogo from "@/components/logo";
import { Input } from "@/components/form-fields";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 bg-droply-cream">
      <form onSubmit={handleLogin} className="bg-white rounded-panel border border-droply-border p-8 w-full max-w-md space-y-4">
        <Link href="/" className="inline-block"><DroplyLogo size={26} /></Link>
        <h1 className="text-2xl font-bold text-droply-espresso">Log in</h1>
        <div>
          <label className="block text-sm font-medium text-droply-espresso mb-1">Email</label>
          <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-droply-espresso mb-1">Password</label>
          <div className="relative">
            <Input required type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="pr-9" />
            <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-droply-muted">
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <Link href="/forgot-password" className="text-droply-pink text-xs font-medium hover:underline mt-1 inline-block">Forgot password?</Link>
        </div>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button disabled={loading} className="w-full bg-droply-pink text-white py-2.5 rounded-xl font-semibold hover:bg-droply-pinkHover disabled:opacity-50">
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>
    </main>
  );
}
