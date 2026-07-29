"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Store,
  BookOpen,
  CalendarClock,
  ShoppingBag,
  MessageSquare,
  CalendarDays,
  Users,
  BarChart3,
  Settings,
  HelpCircle,
  Bell,
  ChevronDown,
} from "lucide-react";
import DroplyLogo from "@/components/logo";
import { createClient } from "@/lib/supabase-browser";
import { useState } from "react";

const NAV_GROUPS = [
  {
    label: null, // Home stands alone, no group heading
    items: [{ href: "/dashboard", label: "Home", icon: LayoutDashboard, growthOnly: false }],
  },
  {
    label: "Sell",
    items: [
      { href: "/dashboard/store", label: "Online Store", icon: Store, growthOnly: false },
      { href: "/dashboard/menu", label: "Menu", icon: BookOpen, growthOnly: false },
      { href: "/dashboard/preorders", label: "Preorders", icon: CalendarClock, growthOnly: false },
      { href: "/dashboard/custom-orders", label: "Custom Orders", icon: MessageSquare, growthOnly: false },
    ],
  },
  {
    label: "Manage",
    items: [
      { href: "/dashboard/orders", label: "Orders", icon: ShoppingBag, growthOnly: false },
      { href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays, growthOnly: true },
      { href: "/dashboard/customers", label: "Customers", icon: Users, growthOnly: false },
      { href: "/dashboard/reports", label: "Reports", icon: BarChart3, growthOnly: true },
    ],
  },
  {
    label: "Account",
    items: [{ href: "/dashboard/settings", label: "Settings", icon: Settings, growthOnly: false }],
  },
];

export default function DashboardShell({
  shopName,
  userEmail,
  plan,
  children,
}: {
  shopName: string;
  userEmail: string;
  plan: "starter" | "growth";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const initials = shopName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="flex min-h-screen bg-droply-cream">
      <aside className="w-[250px] shrink-0 bg-droply-panel min-h-screen flex flex-col justify-between border-r border-droply-border">
        <div>
          <div className="px-5 py-6 flex items-center justify-between">
            <Link href="/dashboard"><DroplyLogo size={28} /></Link>
            <span className="text-[9px] text-droply-muted font-mono">build 2026-07-29-ia</span>
          </div>
          <nav className="px-3 space-y-4">
            {NAV_GROUPS.map((group, gi) => (
              <div key={gi}>
                {group.label && (
                  <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-wider text-droply-muted">{group.label}</p>
                )}
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
                    const Icon = item.icon;
                    const showBadge = item.growthOnly && plan === "starter";
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition ${
                          active ? "bg-droply-lightPink text-droply-pink" : "text-droply-brown hover:bg-droply-cream"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon size={17} strokeWidth={2.2} />
                          {item.label}
                        </span>
                        {showBadge && (
                          <span className="bg-droply-lightPink text-droply-pink text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                            GROWTH
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="bg-white border-b border-droply-border px-6 py-3 flex items-center justify-end gap-5">
          <button className="text-droply-muted hover:text-droply-espresso" aria-label="Help">
            <HelpCircle size={19} />
          </button>
          <button className="text-droply-muted hover:text-droply-espresso" aria-label="Notifications">
            <Bell size={19} />
          </button>
          <div className="relative">
            <button onClick={() => setMenuOpen((v) => !v)} className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-droply-lightPink text-droply-pink text-xs font-semibold flex items-center justify-center">
                {initials}
              </span>
              <span className="text-sm font-medium text-droply-espresso">{shopName}</span>
              <ChevronDown size={14} className="text-droply-muted" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-44 bg-white border border-droply-border rounded-xl shadow-soft py-1 z-10">
                <p className="px-3 py-1.5 text-xs text-droply-muted truncate">{userEmail}</p>
                <button onClick={handleLogout} className="w-full text-left px-3 py-1.5 text-sm text-droply-pink hover:bg-droply-cream">
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
