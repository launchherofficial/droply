"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";
import DroplyLogo from "@/components/logo";
import { Input } from "@/components/form-fields";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setDone(true);
    setLoading(false);
    setTimeout(() => router.push("/login"), 2000);
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 bg-droply-cream">
      <div className="bg-white rounded-panel border border-droply-border p-8 w-full max-w-md space-y-4">
        <Link href="/" className="inline-block"><DroplyLogo size={26} /></Link>
        {done ? (
          <>
            <h1 className="text-2xl font-bold text-droply-espresso">Password updated</h1>
            <p className="text-droply-brown text-sm">Redirecting you to log in...</p>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h1 className="text-2xl font-bold text-droply-espresso">Set a new password</h1>
            <div>
              <label className="block text-sm font-medium text-droply-espresso mb-1">New password</label>
              <Input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-droply-espresso mb-1">Confirm password</label>
              <Input required type="password" minLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button disabled={loading} className="w-full bg-droply-pink text-white py-2.5 rounded-xl font-semibold hover:bg-droply-pinkHover disabled:opacity-50">
              {loading ? "Saving..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
