"use client";
import { useState } from "react";
import { Copy, Check } from "lucide-react";

export default function CopyLinkButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  function handleCopy() {
    const url = `${window.location.origin}/shop/${slug}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 text-sm border border-droply-border text-droply-espresso px-3 py-1.5 rounded-xl font-medium hover:bg-droply-cream"
    >
      {copied ? <Check size={14} className="text-droply-success" /> : <Copy size={14} />}
      {copied ? "Copied!" : "Copy storefront link"}
    </button>
  );
}
