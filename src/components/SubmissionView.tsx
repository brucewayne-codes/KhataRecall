import React, { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink, Play } from "lucide-react";
import type { PublicUser, RoundTripResult } from "../types";

interface SubmissionViewProps {
  user: PublicUser | null;
  geniffyConfigured: boolean;
  geminiConfigured: boolean;
}

const SUBMISSION_LINKS = [
  {
    label: "Studio1 Buildathon 2026 Portal",
    href: "https://www.buildathon.studio1hq.com",
    note: "Official submission dashboard & problem statements",
  },
  {
    label: "Buildathon Rulebook",
    href: "https://www.buildathon.studio1hq.com/rulebook",
    note: "Judging rules, 4-step demo criteria, and requirements",
  },
  {
    label: "Geniffy Developer Feedback Form",
    href: "https://forms.gle/mLqomeCAViCzQPEN7",
    note: "Required short feedback form for Buildathon submission",
  },
  {
    label: "Geniffy API Keys",
    href: "https://geniffy.com/app/keys",
    note: "Create your server-side GENIFFY_API_KEY",
  },
  {
    label: "Geniffy Documentation",
    href: "https://docs.geniffy.com",
    note: "Node.js SDK reference for briefing, memories, and spaces",
  },
];

const VIDEO_SCRIPT = [
  {
    time: "0:00 – 0:30",
    title: "Hook & Problem (PS-02)",
    script:
      "Local kirana stores manage orders and udhar credit in paper khatas and chats. KhataRecall gives every shop owner a digital khata backed by persistent Geniffy memory—isolated per shop in user_<id>.",
  },
  {
    time: "0:30 – 1:05",
    title: "Step 1 — Save",
    script:
      "Sign in as Asha Kirana & General. Enter: 'Mrs. Sen took 2kg Basmati rice and 1L mustard oil on udhar Rs 410. She prefers home delivery after 6 PM.' Point out that the server saves ONLY the user message via mem.memories.add() and logs ₹410 in the Digital Khata ledger.",
  },
  {
    time: "1:05 – 1:35",
    title: "Step 2 — Return & Isolation",
    script:
      "Click 'New session' to completely clear the chat transcript. Switch to Das Provision Stores (user_das_stores) and ask about Mrs. Sen—show it knows nothing. Switch back to Asha Kirana & General.",
  },
  {
    time: "1:35 – 2:15",
    title: "Step 3 & 4 — Retrieve & Continue",
    script:
      "Ask: 'How much does Mrs. Sen owe and when does she prefer delivery?' Expand 'Recalled memory' to show the live Geniffy briefing injected inside <memory> tags before Gemini answered. Then send: 'Mrs. Sen paid Rs 200 cash' and show the Khata balance drops to ₹210.",
  },
  {
    time: "2:15 – 3:00",
    title: "Bonus — Correct, Forget Me & Round-Trip Test",
    script:
      "Open Memories to show learned facts, the Correct button (mem.memories.correct), and Forget Me (client.forgetSpace). Close by showing the automated self-test passing and README.md on the Submission tab.",
  },
];

const CHECKLIST_ITEMS = [
  "Demo shows all four steps: Save, Return, Retrieve, and Continue",
  "Geniffy saves and retrieves information in the core flow (chat + khata ledger)",
  "Each shop has its own isolated space (user_<user_id>) derived from server session",
  "App calls mem.briefing({ cue }) inside <memory> tags before AI responds",
  "After each turn, saves ONLY the user message (never AI replies)",
  "GENIFFY_API_KEY is server-only, not committed, and listed in .env.example",
  "README.md documents where and how Geniffy is used with links to files",
  "Bonus: Correct memory (memories.correct) and Forget me (forgetSpace) included",
  "3-minute video recorded and submitted with developer feedback form",
];

export default function SubmissionView({
  user,
  geniffyConfigured,
  geminiConfigured,
}: SubmissionViewProps) {
  const [readme, setReadme] = useState("");
  const [copiedReadme, setCopiedReadme] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [runningTest, setRunningTest] = useState(false);
  const [testResult, setTestResult] = useState<RoundTripResult | null>(null);

  useEffect(() => {
    fetch("/api/submission/readme")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.content) setReadme(data.content);
      })
      .catch(() => {});
  }, []);

  async function handleRunTest() {
    setRunningTest(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/test/geniffy-roundtrip", { method: "POST" });
      const data = await res.json();
      setTestResult(data);
    } catch {
      setTestResult({ ok: false, error: "Network error while running self-test." });
    } finally {
      setRunningTest(false);
    }
  }

  function handleCopyReadme() {
    if (!readme) return;
    navigator.clipboard.writeText(readme).then(() => {
      setCopiedReadme(true);
      setTimeout(() => setCopiedReadme(false), 2000);
    });
  }

  function handleDownloadReadme() {
    if (!readme) return;
    const blob = new Blob([readme], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "README.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleCopyScript() {
    const text = VIDEO_SCRIPT.map((s) => `[${s.time}] ${s.title}\n${s.script}`).join("\n\n");
    navigator.clipboard.writeText(text).then(() => {
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-8">
      <div>
        <p className="text-xs font-medium text-[#156D4F]">
          Studio1 Buildathon 2026 · PS-02 Digital Khata · Path 1
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141815]">
          Submission Kit & Verification
        </h1>
        <p className="mt-1 text-sm text-[#566058]">
          Direct portal links, 3-minute demo video script, live Geniffy round-trip test, and
          ready-to-submit README.md.
        </p>
      </div>

      {/* Direct Links */}
      <section className="rounded-xl border border-[#E0E5DD] bg-white overflow-hidden">
        <div className="border-b border-[#E0E5DD] px-6 py-4">
          <h2 className="text-base font-semibold text-[#141815]">Direct submission links</h2>
        </div>
        <ul className="divide-y divide-[#E9EDE7]">
          {SUBMISSION_LINKS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-[#FAFBF9]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#141815]">{item.label}</p>
                  <p className="text-xs text-[#566058]">{item.note}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#156D4F] whitespace-nowrap shrink-0">
                  Open
                  <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* Server Config + Round-trip Test */}
      <section className="rounded-xl border border-[#E0E5DD] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#141815]">
              Automated Geniffy round-trip test
            </h2>
            <p className="mt-1 text-xs text-[#566058]">
              Writes a test note, waits with <code className="font-mono">sources.wait()</code>,
              checks <code className="font-mono">briefing()</code> finds it, then erases the test
              space with <code className="font-mono">forgetSpace()</code>.
            </p>
            <p className="mt-2 text-xs text-[#3C453E]">
              GENIFFY_API_KEY: {geniffyConfigured ? "Configured on server" : "Missing on server"}
              <span className="mx-2 text-[#C8CFC5]" aria-hidden="true">·</span>
              GEMINI_API_KEY: {geminiConfigured ? "Configured on server" : "Missing on server"}
            </p>
          </div>
          <button
            type="button"
            disabled={runningTest || !user}
            onClick={handleRunTest}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#156D4F] px-4 py-2 text-xs font-medium text-white hover:bg-[#0F543D] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            {runningTest ? "Running test (up to 60s)..." : user ? "Run live test" : "Sign in to run"}
          </button>
        </div>

        {testResult && (
          <div className="rounded-lg border border-[#E0E5DD] bg-[#FAFBF9] p-4 space-y-2.5">
            <p
              className={`text-xs font-semibold ${
                testResult.ok ? "text-[#156D4F]" : "text-[#B91C1C]"
              }`}
            >
              {testResult.ok ? "Round-trip test passed" : testResult.error || "Round-trip test failed"}
            </p>
            {testResult.requestId && (
              <p className="font-mono text-[11px] text-[#566058]">
                X-Request-ID: {testResult.requestId}
              </p>
            )}
            {testResult.steps && (
              <ul className="divide-y divide-[#E5EAE2] text-xs">
                {testResult.steps.map((s) => (
                  <li key={s.step} className="flex items-center justify-between gap-4 py-2">
                    <div>
                      <span className="font-mono font-medium uppercase text-[#141815]">
                        {s.step}
                      </span>
                      <span className="mx-2 text-[#C8CFC5]" aria-hidden="true">·</span>
                      <span className="text-[#3C453E]">{s.detail}</span>
                    </div>
                    <span className="font-mono tabular-nums text-[#566058] whitespace-nowrap shrink-0">
                      {s.status} · {(s.durationMs / 1000).toFixed(1)}s
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* 3-Minute Demo Video Script */}
      <section className="rounded-xl border border-[#E0E5DD] bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#E0E5DD] px-6 py-4">
          <h2 className="text-base font-semibold text-[#141815]">3-minute demo video script</h2>
          <button
            type="button"
            onClick={handleCopyScript}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DBD0] px-3 py-1.5 text-xs font-medium text-[#141815] hover:bg-[#EFF2ED] whitespace-nowrap shrink-0"
          >
            {copiedScript ? <Check className="h-3.5 w-3.5 text-[#156D4F]" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedScript ? "Copied" : "Copy script"}
          </button>
        </div>
        <div className="divide-y divide-[#E9EDE7]">
          {VIDEO_SCRIPT.map((scene) => (
            <div key={scene.time} className="grid grid-cols-1 md:grid-cols-12 gap-3 px-6 py-4">
              <div className="md:col-span-3">
                <p className="font-mono text-xs tabular-nums text-[#156D4F]">{scene.time}</p>
                <p className="mt-0.5 text-sm font-semibold text-[#141815]">{scene.title}</p>
              </div>
              <p className="md:col-span-9 text-sm leading-relaxed text-[#3C453E]">{scene.script}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Submission Checklist */}
      <section className="rounded-xl border border-[#E0E5DD] bg-white p-6">
        <h2 className="text-base font-semibold text-[#141815] mb-3">Buildathon checklist</h2>
        <ul className="space-y-2.5">
          {CHECKLIST_ITEMS.map((item, idx) => (
            <li key={idx}>
              <label className="flex items-start gap-3 text-sm text-[#141815] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(checked[idx])}
                  onChange={(e) =>
                    setChecked((prev) => ({ ...prev, [idx]: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 rounded border-[#BFC8BC] accent-[#156D4F]"
                />
                <span className={checked[idx] ? "line-through text-[#566058]" : ""}>{item}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* README.md Preview */}
      <section className="rounded-xl border border-[#E0E5DD] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E0E5DD] px-6 py-4">
          <h2 className="text-base font-semibold text-[#141815]">README.md (ready for repo)</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyReadme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DBD0] px-3 py-1.5 text-xs font-medium text-[#141815] hover:bg-[#EFF2ED] whitespace-nowrap shrink-0"
            >
              {copiedReadme ? (
                <Check className="h-3.5 w-3.5 text-[#156D4F]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedReadme ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={handleDownloadReadme}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#156D4F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F543D] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          </div>
        </div>
        <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap p-6 font-mono text-xs leading-relaxed text-[#2F3731] bg-[#FAFBF9]">
          {readme || "Loading README.md..."}
        </pre>
      </section>
    </div>
  );
}
