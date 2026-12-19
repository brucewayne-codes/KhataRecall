import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, Trash2, Pencil, Check, X } from "lucide-react";
import type { GeniffyMemory, GeniffySource, PublicUser } from "../types";

interface MemoriesViewProps {
  user: PublicUser;
  onForgotSpace: () => Promise<void>;
}

export default function MemoriesView({ user, onForgotSpace }: MemoriesViewProps) {
  const [memories, setMemories] = useState<GeniffyMemory[]>([]);
  const [sources, setSources] = useState<GeniffySource[]>([]);
  const [briefing, setBriefing] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMatches, setSearchMatches] = useState<Array<{ id?: number; text?: string }> | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; requestId?: string } | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [actionBusy, setActionBusy] = useState<number | null>(null);
  const [confirmForget, setConfirmForget] = useState(false);
  const [forgetting, setForgetting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadMemories = useCallback(async (q = "") => {
    setLoading(true);
    setError(null);
    try {
      const url = q ? `/api/memories?q=${encodeURIComponent(q)}` : "/api/memories";
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        setError({ message: data.error || "Could not load Geniffy memories.", requestId: data.requestId });
        return;
      }
      setMemories(data.memories || []);
      setSources(data.sources || []);
      setBriefing(data.briefing || "");
      if (q && Array.isArray(data.searchResults)) {
        setSearchMatches(data.searchResults);
      } else {
        setSearchMatches(null);
      }
    } catch {
      setError({ message: "Network error while reading Geniffy memory space." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMemories();
  }, [loadMemories, user.id]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    await loadMemories(searchQuery.trim());
  }

  async function handleSaveCorrection(id: number) {
    if (!editText.trim()) return;
    setActionBusy(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/memories/${id}/correct`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: editText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({ message: data.error || "Correction failed.", requestId: data.requestId });
        return;
      }
      setEditingId(null);
      setEditText("");
      setNotice(`Memory #${id} marked corrected. New source queued (${data.source?.id ?? "ok"}).`);
      await loadMemories(searchQuery.trim());
    } finally {
      setActionBusy(null);
    }
  }

  async function handleDeleteMemory(id: number) {
    setActionBusy(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/memories/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError({ message: data.error || "Could not delete memory.", requestId: data.requestId });
        return;
      }
      setNotice(`Memory #${id} deleted from ${user.spaceName}.`);
      await loadMemories(searchQuery.trim());
    } finally {
      setActionBusy(null);
    }
  }

  async function handleForgetAll() {
    setForgetting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/memories/forget", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError({ message: data.error || "Could not forget space.", requestId: data.requestId });
        return;
      }
      setConfirmForget(false);
      setNotice(data.note || `Erased ${user.spaceName}.`);
      setMemories([]);
      setSources([]);
      setBriefing("Nothing is known about this user yet.");
      await onForgotSpace();
    } finally {
      setForgetting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#141815]">
            Geniffy Memory Vault
          </h1>
          <p className="mt-1 text-sm text-[#566058]">
            Isolated space <span className="font-mono text-[#141815]">{user.spaceName}</span> ·{" "}
            {user.shopName}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadMemories(searchQuery.trim())}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-lg border border-[#D4DBD0] bg-white px-3.5 py-2 text-xs font-medium text-[#141815] hover:bg-[#EFF2ED] whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="rounded-lg border border-[#BBD8C7] bg-[#F1F8F4] px-4 py-3 text-xs font-medium text-[#14533D]">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#F2C6C6] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
          <p className="font-medium">{error.message}</p>
          {error.requestId && (
            <p className="mt-1 font-mono text-[11px]">X-Request-ID: {error.requestId}</p>
          )}
        </div>
      )}

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#566058]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Geniffy memory (e.g. Mrs. Sen, rice, delivery)..."
            className="w-full rounded-lg border border-[#D4DBD0] bg-white py-2.5 pl-10 pr-4 text-sm text-[#141815] focus:border-[#156D4F] focus:outline-none focus:ring-2 focus:ring-[#156D4F]/15"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#156D4F] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0F543D] whitespace-nowrap shrink-0"
        >
          Search
        </button>
      </form>

      {/* Briefing preview */}
      <section className="rounded-xl border border-[#E0E5DD] bg-white p-6">
        <h2 className="text-sm font-semibold text-[#141815]">
          Live briefing preview (mem.briefing)
        </h2>
        <p className="mt-1 text-xs text-[#566058]">
          Injected inside <code className="font-mono">&lt;memory&gt;</code> tags before every AI
          response.
        </p>
        <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-lg bg-[#F4F6F3] p-4 font-mono text-xs leading-relaxed text-[#2F3731]">
          {loading ? "Loading briefing..." : briefing || "Nothing is known about this user yet."}
        </pre>
      </section>

      {searchMatches && searchMatches.length > 0 && (
        <section className="rounded-xl border border-[#E0E5DD] bg-white p-6">
          <h2 className="text-sm font-semibold text-[#141815] mb-3">
            Search matches for “{searchQuery}”
          </h2>
          <ul className="divide-y divide-[#E9EDE7]">
            {searchMatches.map((m, idx) => (
              <li key={m.id ?? idx} className="py-2.5 text-sm text-[#141815]">
                {m.text || JSON.stringify(m)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Learned memories with Correct & Delete */}
      <section className="rounded-xl border border-[#E0E5DD] bg-white overflow-hidden">
        <div className="border-b border-[#E0E5DD] px-6 py-4">
          <h2 className="text-base font-semibold text-[#141815]">
            Learned memories ({memories.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-[#566058]">Reading memories from Geniffy...</div>
        ) : memories.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#141815]">No memories learned yet</p>
            <p className="mt-1 text-xs text-[#566058]">
              Send a message in the Assistant tab. Geniffy learns facts from new sources within a
              few seconds to a minute.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E9EDE7]">
            {memories.map((m) => (
              <li key={m.id} className="px-6 py-4">
                {editingId === m.id ? (
                  <div className="space-y-3">
                    <textarea
                      rows={2}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full rounded-lg border border-[#156D4F] bg-white px-3 py-2 text-sm text-[#141815] focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={actionBusy === m.id}
                        onClick={() => handleSaveCorrection(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#156D4F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F543D]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save correction
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditText("");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D4DBD0] px-3 py-1.5 text-xs font-medium text-[#3C453E] hover:bg-[#EFF2ED]"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm text-[#141815] leading-relaxed">{m.text}</p>
                      <p className="mt-1 text-xs text-[#566058]">
                        <span className="font-mono">#{m.id}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {m.kind}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {m.status}
                        {m.said_at ? ` · ${m.said_at.slice(0, 10)}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(m.id);
                          setEditText(m.text);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E0E5DD] px-2.5 py-1.5 text-xs font-medium text-[#3C453E] hover:bg-[#EFF2ED]"
                      >
                        <Pencil className="h-3 w-3" />
                        Correct
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy === m.id}
                        onClick={() => handleDeleteMemory(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E0E5DD] px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Sources table */}
      {sources.length > 0 && (
        <section className="rounded-xl border border-[#E0E5DD] bg-white overflow-hidden">
          <div className="border-b border-[#E0E5DD] px-6 py-4">
            <h2 className="text-base font-semibold text-[#141815]">
              Ingestion sources ({sources.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E0E5DD] bg-[#FAFBF9] text-left text-xs font-medium text-[#566058]">
                  <th className="px-6 py-3">Source</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Facts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9EDE7]">
                {sources.map((s) => (
                  <tr key={s.id}>
                    <td className="px-6 py-3">
                      <p className="font-medium text-[#141815]">{s.title}</p>
                      <p className="font-mono text-[11px] text-[#566058]">{s.id}</p>
                    </td>
                    <td className="px-6 py-3 text-xs text-[#3C453E]">{s.status}</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#566058]">
                      {s.facts ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Forget Me */}
      <section className="rounded-xl border border-[#F0CFCF] bg-[#FFF9F9] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#991B1B]">Forget me (erase shop space)</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#7F1D1D]">
              Calls <code className="font-mono">client.forgetSpace("{user.spaceName}")</code> to
              permanently erase every memory and source for this shop, plus its local khata ledger.
            </p>
          </div>
          {!confirmForget ? (
            <button
              type="button"
              onClick={() => setConfirmForget(true)}
              className="rounded-lg border border-[#DC2626] bg-white px-4 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap shrink-0"
            >
              Forget me
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={forgetting}
                onClick={handleForgetAll}
                className="rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#991B1B] disabled:opacity-60 whitespace-nowrap"
              >
                {forgetting ? "Erasing..." : "Confirm erase all"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmForget(false)}
                className="rounded-lg border border-[#D4DBD0] bg-white px-3 py-2 text-xs font-medium text-[#3C453E]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
