"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import DroplyLogo from "@/components/logo";

const LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/for-home-bakers", label: "For Home Bakers" }
];

export default function MarketingHeader() {
  const pathname = usePathname();
  return (
    <header className="bg-droply-espresso">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link href="/"><DroplyLogo size={26} dark textClassName="text-lg" /></Link>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`pb-1 border-b-2 ${pathname === link.href ? "text-white border-droply-pink" : "text-white/90 border-transparent hover:text-white"}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm font-medium text-white/90 hover:text-white">Log in</Link>
          <Link href="/signup" className="bg-droply-pink text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-droply-pinkHover">Start for free</Link>
        </div>
      </div>
    </header>
  );
}
