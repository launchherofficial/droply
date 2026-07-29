"use client";

import { useState, useMemo } from "react";
import { formatCents } from "@/lib/types";
import Card from "@/components/card";
import EmptyState from "@/components/empty-state";

type Customer = { name: string; email: string; phone: string | null; orderCount: number; totalSpent: number; lastOrder: string; firstOrder: string; notes: string[] };

export default function CustomersClient({ customers }: { customers: Customer[] }) {
  const [search, setSearch] = useState("");

  const returningCount = customers.filter((c) => c.orderCount > 1).length;
  const newCount = customers.length - returningCount;
  const avgValue = customers.length > 0 ? Math.round(customers.reduce((s, c) => s + c.totalSpent, 0) / customers.length) : 0;

  const filtered = useMemo(() => {
    if (!search.trim()) return customers;
    const q = search.toLowerCase();
    return customers.filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || (c.phone ?? "").toLowerCase().includes(q));
  }, [customers, search]);

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-droply-espresso mb-1">Customers</h1>
      <p className="text-droply-brown text-sm mb-6">Automatically built from your order history — no data entry needed.</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <Card><p className="text-droply-muted text-xs uppercase font-semibold">Total customers</p><p className="text-xl font-bold text-droply-espresso font-serif">{customers.length}</p></Card>
        <Card><p className="text-droply-muted text-xs uppercase font-semibold">Returning</p><p className="text-xl font-bold text-droply-espresso font-serif">{returningCount}</p></Card>
        <Card><p className="text-droply-muted text-xs uppercase font-semibold">New</p><p className="text-xl font-bold text-droply-espresso font-serif">{newCount}</p></Card>
        <Card><p className="text-droply-muted text-xs uppercase font-semibold">Avg. value</p><p className="text-xl font-bold text-droply-espresso font-serif">{formatCents(avgValue)}</p></Card>
      </div>

      {customers.length === 0 ? (
        <EmptyState title="No customers yet" description="Customer profiles will be created automatically when someone places an order." />
      ) : (
        <>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full sm:w-80 border border-droply-border rounded-xl px-3 py-2 text-sm mb-4"
          />
          <div className="bg-white rounded-panel border border-droply-border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-droply-cream text-droply-muted text-left">
                <tr><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Orders</th><th className="px-5 py-3">Total spent</th><th className="px-5 py-3">Last order</th><th className="px-5 py-3">Notes</th></tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-droply-muted">No customers match your search.</td></tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c.email} className="border-t border-droply-border">
                      <td className="px-5 py-3"><p className="font-medium text-droply-espresso">{c.name}</p><p className="text-droply-muted text-xs">{c.email}{c.phone ? ` · ${c.phone}` : ""}</p></td>
                      <td className="px-5 py-3">{c.orderCount}</td>
                      <td className="px-5 py-3">{formatCents(c.totalSpent)}</td>
                      <td className="px-5 py-3 text-droply-brown">{new Date(c.lastOrder).toLocaleDateString()}</td>
                      <td className="px-5 py-3 text-droply-brown max-w-xs truncate">{c.notes.join(" · ") || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
