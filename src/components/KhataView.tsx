import React, { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import type { CustomerSummary, LedgerEntry, LedgerEntryType } from "../types";

interface KhataViewProps {
  entries: LedgerEntry[];
  customers: CustomerSummary[];
  onAddEntry: (entry: {
    customer: string;
    type: LedgerEntryType;
    amount: number;
    items: string;
    dueDate: string;
  }) => Promise<void>;
}

const TYPE_LABELS: Record<LedgerEntryType, string> = {
  udhar: "Udhar (Credit)",
  jama: "Jama (Paid)",
  order: "Order",
  note: "Note",
};

export default function KhataView({ entries, customers, onAddEntry }: KhataViewProps) {
  const [filter, setFilter] = useState<"all" | LedgerEntryType>("all");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [customer, setCustomer] = useState("");
  const [type, setType] = useState<LedgerEntryType>("udhar");
  const [amount, setAmount] = useState("");
  const [items, setItems] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const totals = useMemo(() => {
    let udhar = 0;
    let jama = 0;
    for (const e of entries) {
      if (e.type === "udhar") udhar += e.amount;
      if (e.type === "jama") jama += e.amount;
    }
    return {
      udhar,
      jama,
      due: Math.max(0, udhar - jama),
      customers: customers.length,
    };
  }, [entries, customers]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (filter !== "all" && e.type !== filter) return false;
      if (!q) return true;
      return (
        e.customer.toLowerCase().includes(q) ||
        e.items.toLowerCase().includes(q) ||
        e.rawText.toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!customer.trim()) {
      setFormError("Enter a customer name.");
      return;
    }
    setSaving(true);
    try {
      await onAddEntry({
        customer: customer.trim(),
        type,
        amount: Math.max(0, Math.round(Number(amount) || 0)),
        items: items.trim(),
        dueDate: dueDate.trim(),
      });
      setCustomer("");
      setAmount("");
      setItems("");
      setDueDate("");
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not add entry.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#141815]">
            Digital Khata Ledger
          </h1>
          <p className="mt-1 text-sm text-[#566058]">
            Structured balances synced from your chat messages and manual entries.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg bg-[#156D4F] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0F543D] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          {showForm ? "Close form" : "Add entry"}
        </button>
      </div>

      {/* Summary metrics strip — flat hairline, tabular figures */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E0E5DD] rounded-xl border border-[#E0E5DD] bg-white">
        <div className="p-5">
          <p className="text-xs font-medium text-[#566058]">Total udhar</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#B45309]">
            ₹{totals.udhar.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#566058]">Total jama</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#156D4F]">
            ₹{totals.jama.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#566058]">Net balance due</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#141815]">
            ₹{totals.due.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#566058]">Active customers</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#141815]">
            {totals.customers}
          </p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[#E0E5DD] bg-white p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#141815]">
            Record entry (saved to ledger and Geniffy)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-[#3C453E] mb-1.5">Customer</label>
              <input
                type="text"
                required
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                placeholder="e.g. Mrs. Sen"
                className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3 py-2 text-sm focus:border-[#156D4F] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3C453E] mb-1.5">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as LedgerEntryType)}
                className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3 py-2 text-sm focus:border-[#156D4F] focus:bg-white focus:outline-none"
              >
                <option value="udhar">Udhar (Credit)</option>
                <option value="jama">Jama (Paid)</option>
                <option value="order">Order</option>
                <option value="note">Note</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3C453E] mb-1.5">Amount (₹)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#156D4F] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3C453E] mb-1.5">Due / note</label>
              <input
                type="text"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                placeholder="e.g. Friday"
                className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3 py-2 text-sm focus:border-[#156D4F] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3C453E] mb-1.5">Items / details</label>
            <input
              type="text"
              value={items}
              onChange={(e) => setItems(e.target.value)}
              placeholder="e.g. 2kg Basmati rice, 1L mustard oil"
              className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3 py-2 text-sm focus:border-[#156D4F] focus:bg-white focus:outline-none"
            />
          </div>
          {formError && <p className="text-xs text-[#B91C1C]">{formError}</p>}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#156D4F] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F543D] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save entry"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-[#D4DBD0] px-4 py-2 text-sm font-medium text-[#3C453E] hover:bg-[#EFF2ED]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Customer Balances */}
      {customers.length > 0 && (
        <section className="rounded-xl border border-[#E0E5DD] bg-white overflow-hidden">
          <div className="border-b border-[#E0E5DD] px-6 py-4">
            <h2 className="text-base font-semibold text-[#141815]">Customer balances</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E0E5DD] bg-[#FAFBF9] text-left text-xs font-medium text-[#566058]">
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3 text-right">Udhar</th>
                  <th className="px-6 py-3 text-right">Jama</th>
                  <th className="px-6 py-3 text-right">Balance due</th>
                  <th className="px-6 py-3 text-right">Entries</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9EDE7]">
                {customers.map((row) => (
                  <tr key={row.customer} className="hover:bg-[#FAFBF9]">
                    <td className="px-6 py-3 font-medium text-[#141815]">{row.customer}</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#B45309]">
                      ₹{row.udharTotal.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#156D4F]">
                      ₹{row.jamaTotal.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-3 text-right font-mono font-medium tabular-nums text-[#141815]">
                      ₹{row.balanceDue.toLocaleString("en-IN")}
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#566058]">
                      {row.entryCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Entries log */}
      <section className="rounded-xl border border-[#E0E5DD] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E0E5DD] px-6 py-4">
          <div className="flex items-center gap-1 rounded-lg bg-[#EFF2ED] p-1">
            {(["all", "udhar", "jama", "order", "note"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab
                    ? "bg-white text-[#141815] shadow-xs"
                    : "text-[#566058] hover:text-[#141815]"
                }`}
              >
                {tab === "all" ? "All" : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#566058]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter customer or item..."
              className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] py-1.5 pl-8 pr-3 text-xs text-[#141815] focus:border-[#156D4F] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#141815]">No ledger entries yet</p>
            <p className="mt-1 text-xs text-[#566058]">
              Log an entry above or mention an udhar, jama payment, or order in the Assistant tab.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E0E5DD] bg-[#FAFBF9] text-left text-xs font-medium text-[#566058]">
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Details</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9EDE7]">
                {filteredEntries.map((e) => (
                  <tr key={e.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-6 py-3 font-mono text-xs tabular-nums text-[#566058] whitespace-nowrap">
                      {new Date(e.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </td>
                    <td className="px-6 py-3 font-medium text-[#141815] whitespace-nowrap">
                      {e.customer}
                    </td>
                    <td className="px-6 py-3 text-xs text-[#566058] whitespace-nowrap">
                      {TYPE_LABELS[e.type]}
                    </td>
                    <td className="px-6 py-3 text-xs text-[#3C453E] max-w-md truncate">
                      {e.items || e.rawText}
                      {e.dueDate ? ` · Due: ${e.dueDate}` : ""}
                    </td>
                    <td
                      className={`px-6 py-3 text-right font-mono tabular-nums whitespace-nowrap ${
                        e.type === "jama"
                          ? "text-[#156D4F]"
                          : e.type === "udhar"
                            ? "text-[#B45309]"
                            : "text-[#141815]"
                      }`}
                    >
                      {e.amount > 0 ? `₹${e.amount.toLocaleString("en-IN")}` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
