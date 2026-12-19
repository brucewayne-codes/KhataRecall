import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, RefreshCw, Send, ArrowRightLeft } from "lucide-react";
import type { ChatMessageRecord, DemoShop, LedgerEntry, PublicUser } from "../types";

interface AssistantViewProps {
  user: PublicUser;
  demoShops: DemoShop[];
  messages: ChatMessageRecord[];
  sessionId: string;
  recentEntries: LedgerEntry[];
  onSendMessage: (message: string) => Promise<void>;
  onNewSession: () => Promise<void>;
  onSwitchShop: (shop: DemoShop) => Promise<void>;
  onOpenKhata: () => void;
  onOpenMemories: () => void;
  sending: boolean;
  lastError: { message: string; requestId?: string; code?: string } | null;
}

const DEMO_PROMPTS = [
  {
    step: "1. Save",
    text: "Mrs. Sen took 2kg Basmati rice and 1L mustard oil on udhar Rs 410. She prefers home delivery after 6 PM.",
  },
  {
    step: "3. Retrieve",
    text: "How much does Mrs. Sen owe and when does she prefer delivery?",
  },
  {
    step: "4. Continue",
    text: "Mrs. Sen paid Rs 200 cash toward her balance and ordered 1 packet Tata Salt.",
  },
];

export default function AssistantView({
  user,
  demoShops,
  messages,
  sessionId,
  recentEntries,
  onSendMessage,
  onNewSession,
  onSwitchShop,
  onOpenKhata,
  onOpenMemories,
  sending,
  lastError,
}: AssistantViewProps) {
  const [input, setInput] = useState("");
  const [expandedBriefingId, setExpandedBriefingId] = useState<string | null>(null);
  const [switchingShopId, setSwitchingShopId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput("");
    await onSendMessage(trimmed);
  }

  async function handleSwitch(shop: DemoShop) {
    setSwitchingShopId(shop.id);
    try {
      await onSwitchShop(shop);
    } finally {
      setSwitchingShopId(null);
    }
  }

  const otherDemoShops = demoShops.filter((s) => s.id !== user.id);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main conversation panel */}
        <section className="lg:col-span-8 flex flex-col rounded-xl border border-[#E0E5DD] bg-white overflow-hidden min-h-[600px]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E0E5DD] px-6 py-4">
            <div>
              <h1 className="text-lg font-semibold text-[#141815]">{user.shopName}</h1>
              <p className="text-xs text-[#566058]">
                {user.ownerName}
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-mono">{user.spaceName}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                Session <span className="font-mono">{sessionId.slice(-6)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onNewSession}
              disabled={sending}
              className="flex items-center gap-1.5 rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3 py-1.5 text-xs font-medium text-[#141815] transition-colors hover:bg-[#EFF2ED] whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              New session
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col justify-center py-8">
                <p className="text-xs font-medium text-[#156D4F]">
                  Recall · Respond · Remember
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141815]">
                  Log an order, credit, or ask about a customer.
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#566058]">
                  Before answering, KhataRecall fetches a briefing from{" "}
                  <code className="font-mono text-xs text-[#141815]">{user.spaceName}</code>. After
                  answering, it saves only what you wrote—never AI guesses.
                </p>

                <div className="mt-6 space-y-2.5">
                  {DEMO_PROMPTS.map((item) => (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => setInput(item.text)}
                      className="block w-full rounded-lg border border-[#E0E5DD] bg-[#FAFBF9] px-4 py-3 text-left transition-colors hover:border-[#156D4F]/50 hover:bg-[#F2F6F2]"
                    >
                      <span className="text-xs font-medium text-[#156D4F]">{item.step}</span>
                      <p className="mt-1 text-sm text-[#141815]">{item.text}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#156D4F] text-white"
                        : "bg-[#F4F6F3] text-[#141815] border border-[#E5EAE2]"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>

                  {/* Quiet unboxed turn metadata */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#566058] px-1">
                    <span>
                      {new Date(msg.createdAt).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {msg.role === "user" && msg.memorySavedSourceId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#156D4F]">
                          Saved to Geniffy ({msg.memorySavedSourceId.slice(0, 8)})
                        </span>
                      </>
                    )}
                    {msg.role === "user" && msg.memorySavedError && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#B91C1C]">
                          Save failed: {msg.memorySavedError}
                        </span>
                      </>
                    )}
                    {msg.role === "user" && msg.ledgerEntryId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={onOpenKhata}
                          className="underline hover:text-[#141815]"
                        >
                          Logged in khata
                        </button>
                      </>
                    )}
                    {msg.role === "assistant" && msg.memoryBriefingUsed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedBriefingId(
                              expandedBriefingId === msg.id ? null : msg.id,
                            )
                          }
                          className="inline-flex items-center gap-1 font-medium text-[#156D4F] hover:underline"
                        >
                          {expandedBriefingId === msg.id ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                          Recalled memory
                        </button>
                      </>
                    )}
                  </div>

                  {msg.role === "assistant" &&
                    msg.memoryBriefingUsed &&
                    expandedBriefingId === msg.id && (
                      <div className="mt-2 w-full max-w-[88%] rounded-lg border border-[#D8E0D5] bg-[#FAFBF9] p-3.5 text-xs">
                        <p className="font-medium text-[#3C453E] mb-1.5">
                          Briefing injected inside &lt;memory&gt; tags before responding:
                        </p>
                        <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#2F3731]">
                          {msg.memoryBriefingUsed}
                        </pre>
                      </div>
                    )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex flex-col items-start">
                <div className="rounded-xl border border-[#E5EAE2] bg-[#F4F6F3] px-4 py-3 text-sm text-[#566058]">
                  Recalling briefing from Geniffy and responding...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {lastError && (
            <div className="mx-6 mb-3 rounded-lg border border-[#F2C6C6] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
              <p className="font-medium">{lastError.message}</p>
              {lastError.requestId && (
                <p className="mt-1 font-mono text-[11px]">
                  X-Request-ID: {lastError.requestId}
                </p>
              )}
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-[#E0E5DD] bg-[#FAFBF9] px-4 py-3.5 sm:px-6"
          >
            <div className="flex items-end gap-3">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit(e);
                  }
                }}
                placeholder="Type an order, udhar, jama payment, or ask about a customer..."
                className="flex-1 resize-none rounded-lg border border-[#D4DBD0] bg-white px-3.5 py-2.5 text-sm text-[#141815] focus:border-[#156D4F] focus:outline-none focus:ring-2 focus:ring-[#156D4F]/15"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="flex h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#156D4F] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0F543D] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </div>
            <p className="mt-2 text-[11px] text-[#566058]">
              Only your message is saved to Geniffy so AI replies never pollute customer facts.
            </p>
          </form>
        </section>

        {/* Right rail: Isolation switcher & recent khata activity */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-[#E0E5DD] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#141815]">Isolated memory space</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#566058]">
              Bound strictly from your signed server session cookie:
            </p>
            <p className="mt-2.5 rounded-md bg-[#F2F5F0] px-3 py-2 font-mono text-xs text-[#141815]">
              {user.spaceName}
            </p>

            <div className="mt-4 flex items-center gap-3 text-xs font-medium">
              <button
                type="button"
                onClick={onOpenMemories}
                className="text-[#156D4F] hover:underline"
              >
                Inspect memories
              </button>
              <span className="text-[#C8CFC5]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onNewSession}
                className="text-[#566058] hover:text-[#141815] hover:underline"
              >
                Clear chat only
              </button>
            </div>

            {otherDemoShops.length > 0 && (
              <div className="mt-5 border-t border-[#E0E5DD] pt-4">
                <p className="text-xs font-medium text-[#566058] mb-2">
                  Test isolation by switching shop
                </p>
                {otherDemoShops.map((shop) => (
                  <button
                    key={shop.id}
                    type="button"
                    disabled={switchingShopId !== null}
                    onClick={() => handleSwitch(shop)}
                    className="flex w-full items-center justify-between rounded-lg border border-[#E0E5DD] px-3 py-2.5 text-left transition-colors hover:bg-[#F4F6F3] disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#141815]">
                        {shop.shopName}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#566058]">
                        user_{shop.id}
                      </p>
                    </div>
                    <ArrowRightLeft className="h-3.5 w-3.5 text-[#566058] shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E0E5DD] bg-white p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#141815]">Recent khata entries</h2>
              <button
                type="button"
                onClick={onOpenKhata}
                className="text-xs font-medium text-[#156D4F] hover:underline"
              >
                View all
              </button>
            </div>

            {recentEntries.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#566058]">
                No entries recorded yet. Send an udhar, jama payment, or order message in the chat to
                log it automatically.
              </p>
            ) : (
              <ul className="divide-y divide-[#E9EDE7]">
                {recentEntries.slice(0, 5).map((entry) => (
                  <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-medium text-[#141815]">
                        {entry.customer}
                      </p>
                      {entry.amount > 0 && (
                        <span
                          className={`font-mono text-xs tabular-nums whitespace-nowrap shrink-0 ${
                            entry.type === "jama"
                              ? "text-[#156D4F]"
                              : entry.type === "udhar"
                                ? "text-[#B45309]"
                                : "text-[#141815]"
                          }`}
                        >
                          {entry.type === "jama" ? "−" : entry.type === "udhar" ? "+" : ""}₹
                          {entry.amount.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#566058]">
                      {entry.type === "udhar"
                        ? "Credit"
                        : entry.type === "jama"
                          ? "Paid"
                          : entry.type === "order"
                            ? "Order"
                            : "Note"}
                      {entry.items ? ` · ${entry.items}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
