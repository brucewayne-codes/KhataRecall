import { useCallback, useEffect, useState } from "react";
import AssistantView from "./components/AssistantView";
import AuthGate from "./components/AuthGate";
import KhataView from "./components/KhataView";
import MemoriesView from "./components/MemoriesView";
import SubmissionView from "./components/SubmissionView";
import type {
  ChatMessageRecord,
  CustomerSummary,
  DemoShop,
  LedgerEntry,
  LedgerEntryType,
  PublicUser,
} from "./types";

type Tab = "assistant" | "khata" | "memories" | "submission";

const DEMO_PASSWORDS: Record<string, string> = {
  asha_kirana: "khata-demo-1",
  das_stores: "khata-demo-2",
};

export default function App() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [demoShops, setDemoShops] = useState<DemoShop[]>([]);
  const [geniffyConfigured, setGeniffyConfigured] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [booting, setBooting] = useState(true);

  const [tab, setTab] = useState<Tab>("assistant");
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<{
    message: string;
    requestId?: string;
    code?: string;
  } | null>(null);

  const loadShopData = useCallback(async () => {
    const [chatRes, khataRes] = await Promise.all([
      fetch("/api/chat/session"),
      fetch("/api/khata"),
    ]);
    if (chatRes.ok) {
      const chatData = await chatRes.json();
      setSessionId(chatData.sessionId || "");
      setMessages(chatData.messages || []);
    }
    if (khataRes.ok) {
      const khataData = await khataRes.json();
      setEntries(khataData.entries || []);
      setCustomers(khataData.customers || []);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then(async (data) => {
        setDemoShops(data.demoShops || []);
        setGeniffyConfigured(Boolean(data.geniffyConfigured));
        setGeminiConfigured(Boolean(data.geminiConfigured));
        if (data.user) {
          setUser(data.user);
          await loadShopData();
        }
      })
      .finally(() => setBooting(false));
  }, [loadShopData]);

  async function handleAuthenticated(nextUser: PublicUser) {
    setUser(nextUser);
    setChatError(null);
    await loadShopData();
    setTab("assistant");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMessages([]);
    setEntries([]);
    setCustomers([]);
    setChatError(null);
    setTab("assistant");
  }

  async function handleSwitchShop(shop: DemoShop) {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: shop.email,
        password: DEMO_PASSWORDS[shop.id] || "",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      await handleAuthenticated(data.user);
    }
  }

  async function handleNewSession() {
    if (!user) return;
    setChatError(null);
    const res = await fetch("/api/chat/new-session", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setSessionId(data.sessionId || "");
      setMessages([]);
    }
  }

  async function handleSendMessage(message: string) {
    setSending(true);
    setChatError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError({
          message: data.error || "Could not process message.",
          requestId: data.requestId,
          code: data.code,
        });
        return;
      }
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      if (data.ledgerEntry) {
        const khataRes = await fetch("/api/khata");
        if (khataRes.ok) {
          const khataData = await khataRes.json();
          setEntries(khataData.entries || []);
          setCustomers(khataData.customers || []);
        }
      }
    } catch {
      setChatError({ message: "Network error while contacting server." });
    } finally {
      setSending(false);
    }
  }

  async function handleAddLedgerEntry(entry: {
    customer: string;
    type: LedgerEntryType;
    amount: number;
    items: string;
    dueDate: string;
  }) {
    const res = await fetch("/api/khata/entry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to save entry.");
    }
    const khataRes = await fetch("/api/khata");
    if (khataRes.ok) {
      const khataData = await khataRes.json();
      setEntries(khataData.entries || []);
      setCustomers(khataData.customers || []);
    }
  }

  async function handleForgotSpace() {
    setMessages([]);
    setEntries([]);
    setCustomers([]);
    await loadShopData();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] text-[#141815]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-20 border-b border-[#E0E5DD] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setTab("assistant")}
            className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[#141815] whitespace-nowrap shrink-0"
          >
            KhataRecall
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {(
              [
                ["assistant", "Assistant"],
                ["khata", "Khata"],
                ["memories", "Memories"],
                ["submission", "Submission"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  tab === key
                    ? "text-[#141815] border-b-2 border-[#156D4F]"
                    : "text-[#566058] hover:text-[#141815]"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-[#D4DBD0] bg-white px-4 py-2 text-xs font-medium text-[#141815] transition-colors hover:bg-[#EFF2ED] whitespace-nowrap shrink-0"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setTab("submission")}
                className="rounded-lg bg-[#156D4F] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0F543D] whitespace-nowrap shrink-0"
              >
                Submission kit
              </button>
            )}
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="flex md:hidden items-center justify-around border-t border-[#E9EDE7] px-2 py-2 text-xs font-medium">
          {(
            [
              ["assistant", "Assistant"],
              ["khata", "Khata"],
              ["memories", "Memories"],
              ["submission", "Submission"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-1 rounded-md whitespace-nowrap shrink-0 ${
                tab === key ? "text-[#156D4F] bg-[#EFF4F0]" : "text-[#566058]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1">
        {booting ? (
          <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-[#566058]">
            Loading KhataRecall...
          </div>
        ) : tab === "submission" ? (
          <SubmissionView
            user={user}
            geniffyConfigured={geniffyConfigured}
            geminiConfigured={geminiConfigured}
          />
        ) : !user ? (
          <AuthGate
            demoShops={demoShops}
            geniffyConfigured={geniffyConfigured}
            onAuthenticated={handleAuthenticated}
            onOpenSubmission={() => setTab("submission")}
          />
        ) : tab === "assistant" ? (
          <AssistantView
            user={user}
            demoShops={demoShops}
            messages={messages}
            sessionId={sessionId}
            recentEntries={entries}
            onSendMessage={handleSendMessage}
            onNewSession={handleNewSession}
            onSwitchShop={handleSwitchShop}
            onOpenKhata={() => setTab("khata")}
            onOpenMemories={() => setTab("memories")}
            sending={sending}
            lastError={chatError}
          />
        ) : tab === "khata" ? (
          <KhataView
            entries={entries}
            customers={customers}
            onAddEntry={handleAddLedgerEntry}
          />
        ) : (
          <MemoriesView user={user} onForgotSpace={handleForgotSpace} />
        )}
      </main>

      <footer className="border-t border-[#E0E5DD] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-[#566058]">
          <p>KhataRecall · Studio1 Buildathon 2026 (PS-02 Retail · Path 1)</p>
          <div className="flex items-center gap-4">
            <a
              href="https://www.buildathon.studio1hq.com/rulebook"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#141815] hover:underline"
            >
              Rulebook
            </a>
            <a
              href="https://docs.geniffy.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#141815] hover:underline"
            >
              Geniffy Docs
            </a>
            <a
              href="https://forms.gle/mLqomeCAViCzQPEN7"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#141815] hover:underline"
            >
              Feedback Form
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
