"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";
import DroplyLogo from "@/components/logo";
import { Input } from "@/components/form-fields";

export default function ForgotPasswordPage() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) setError(error.message);
    else setSent(true);
    setLoading(false);
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 bg-droply-cream">
      <div className="bg-white rounded-panel border border-droply-border p-8 w-full max-w-md space-y-4">
        <Link href="/" className="inline-block"><DroplyLogo size={26} /></Link>
        {sent ? (
          <>
            <h1 className="text-2xl font-bold text-droply-espresso">Check your email</h1>
            <p className="text-droply-brown text-sm">If an account exists for <strong>{email}</strong>, we've sent a password reset link.</p>
            <Link href="/login" className="inline-block text-droply-pink font-semibold text-sm hover:underline">Back to log in</Link>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h1 className="text-2xl font-bold text-droply-espresso">Reset your password</h1>
            <p className="text-droply-brown text-sm">Enter your email and we'll send you a link to reset your password.</p>
            <Input required type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button disabled={loading} className="w-full bg-droply-pink text-white py-2.5 rounded-xl font-semibold hover:bg-droply-pinkHover disabled:opacity-50">
              {loading ? "Sending..." : "Send reset link"}
            </button>
            <Link href="/login" className="block text-center text-droply-brown text-sm hover:underline">Back to log in</Link>
          </form>
        )}
      </div>
    </main>
  );
}
