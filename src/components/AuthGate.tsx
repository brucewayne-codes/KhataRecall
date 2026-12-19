import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { DemoShop, PublicUser } from "../types";

interface AuthGateProps {
  demoShops: DemoShop[];
  geniffyConfigured: boolean;
  onAuthenticated: (user: PublicUser) => void;
  onOpenSubmission: () => void;
}

const DEMO_PASSWORDS: Record<string, string> = {
  asha_kirana: "khata-demo-1",
  das_stores: "khata-demo-2",
};

export default function AuthGate({
  demoShops,
  geniffyConfigured,
  onAuthenticated,
  onOpenSubmission,
}: AuthGateProps) {
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = mode === "signin" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "signin"
          ? { email, password }
          : { email, password, shopName, ownerName, neighborhood };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }
      onAuthenticated(data.user);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(shop: DemoShop) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: shop.email,
          password: DEMO_PASSWORDS[shop.id] || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Demo sign-in failed.");
        return;
      }
      onAuthenticated(data.user);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 lg:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left: Editorial value statement + real shop photography */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#566058]">
              Studio1 Buildathon 2026
              <span className="mx-2 text-[#C8CFC5]" aria-hidden="true">·</span>
              PS-02 Retail
              <span className="mx-2 text-[#C8CFC5]" aria-hidden="true">·</span>
              Path 1: Geniffy Memory
            </p>
            <h1 className="text-[clamp(2.2rem,3.8vw,3.4rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#141815]">
              A digital khata that remembers every customer.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#465048]">
              Capture daily orders, <span className="text-[#141815] font-medium">udhar</span> (credit),{" "}
              <span className="text-[#141815] font-medium">jama</span> (payments), and delivery preferences
              in plain conversation. Every shop gets its own isolated Geniffy memory space so nothing carries
              between stores.
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E0E5DD] bg-[#EFF2ED] aspect-[16/9]">
            {!heroImgError ? (
              <img
                src="/src/assets/images/kirana_counter_hero_1797689324093.jpg"
                alt="Neighbourhood kirana shop counter with open paper khata ledger and spice baskets"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#E7EDE5] to-[#D6E2D7] p-8 text-center">
                <p className="text-sm font-medium text-[#156D4F]">
                  KhataRecall · Digital ledger for neighbourhood retail
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-[#E0E5DD] pt-6">
            <div>
              <p className="text-xs font-mono text-[#566058]">01</p>
              <p className="mt-1 text-sm font-semibold text-[#141815]">Save</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#566058]">
                Stores only user messages in Geniffy.
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#566058]">02</p>
              <p className="mt-1 text-sm font-semibold text-[#141815]">Return</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#566058]">
                Start a fresh session or switch shops.
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#566058]">03</p>
              <p className="mt-1 text-sm font-semibold text-[#141815]">Retrieve</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#566058]">
                Calls briefing before AI replies.
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#566058]">04</p>
              <p className="mt-1 text-sm font-semibold text-[#141815]">Continue</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#566058]">
                Answers accurately and updates khata.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Sign-in sheet */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="rounded-xl border border-[#E0E5DD] bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-[#E0E5DD] pb-4 mb-6">
              <div className="flex items-center gap-4 text-sm font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                  }}
                  className={`pb-1 transition-colors whitespace-nowrap shrink-0 ${
                    mode === "signin"
                      ? "text-[#141815] border-b-2 border-[#156D4F]"
                      : "text-[#566058] hover:text-[#141815]"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError(null);
                  }}
                  className={`pb-1 transition-colors whitespace-nowrap shrink-0 ${
                    mode === "register"
                      ? "text-[#141815] border-b-2 border-[#156D4F]"
                      : "text-[#566058] hover:text-[#141815]"
                  }`}
                >
                  Create shop
                </button>
              </div>
              <button
                type="button"
                onClick={onOpenSubmission}
                className="text-xs font-medium text-[#156D4F] hover:underline whitespace-nowrap shrink-0"
              >
                Submission kit
              </button>
            </div>

            {!geniffyConfigured && (
              <div className="mb-5 rounded-lg border border-[#E5C9A8] bg-[#FFF8EE] px-4 py-3 text-xs leading-relaxed text-[#7C3A06]">
                <span className="font-semibold">Server setup needed:</span> Set{" "}
                <code className="font-mono">GENIFFY_API_KEY</code> in your server environment
                secrets (key from{" "}
                <a
                  href="https://geniffy.com/app/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-medium"
                >
                  geniffy.com/app/keys
                </a>
                ).
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#3C453E] mb-1.5">
                      Shop name
                    </label>
                    <input
                      type="text"
                      required
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="e.g. Bose Provision Store"
                      className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#141815] focus:border-[#156D4F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#156D4F]/15"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#3C453E] mb-1.5">
                        Owner name
                      </label>
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="e.g. Priya Bose"
                        className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#141815] focus:border-[#156D4F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#156D4F]/15"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3C453E] mb-1.5">
                        Area
                      </label>
                      <input
                        type="text"
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        placeholder="e.g. Shyambazar"
                        className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#141815] focus:border-[#156D4F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#156D4F]/15"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-[#3C453E] mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="shop@example.com"
                  className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#141815] focus:border-[#156D4F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#156D4F]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3C453E] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-lg border border-[#D4DBD0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#141815] focus:border-[#156D4F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#156D4F]/15"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-[#F2C6C6] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#156D4F] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0F543D] disabled:opacity-60"
              >
                {submitting
                  ? "Signing in..."
                  : mode === "signin"
                    ? "Sign in to shop"
                    : "Create shop account"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {demoShops.length > 0 && (
              <div className="mt-7 border-t border-[#E0E5DD] pt-5">
                <p className="text-xs font-medium text-[#566058] mb-3">
                  Quick demo shops (separate isolated spaces)
                </p>
                <div className="space-y-2">
                  {demoShops.map((shop) => (
                    <button
                      key={shop.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDemoLogin(shop)}
                      className="flex w-full items-center justify-between rounded-lg border border-[#E0E5DD] bg-[#FAFBF9] px-3.5 py-2.5 text-left transition-colors hover:border-[#156D4F]/50 hover:bg-[#F2F6F2] disabled:opacity-60"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#141815]">
                          {shop.shopName}
                        </p>
                        <p className="truncate text-xs text-[#566058]">
                          {shop.neighborhood} · <span className="font-mono">user_{shop.id}</span>
                        </p>
                      </div>
                      <span className="ml-3 text-xs font-medium text-[#156D4F] whitespace-nowrap shrink-0">
                        Open
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
