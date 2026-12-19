# KhataRecall — Digital Khata for Neighbourhood Retail

**Studio1 Buildathon 2026 · PS-02 (Retail) · Path 1: Geniffy Inside a Product**

KhataRecall replaces fragile paper *khatas* with a natural-language ledger powered by persistent, per-shop **Geniffy** memory. Shop owners log orders, *udhar* (credit given), *jama* (payments received), and customer preferences in plain English or Hinglish. When they return in a brand-new session, KhataRecall recalls what matters before answering.

---

## Where and How Geniffy Is Used

Every Geniffy call lives strictly on the Express server. `GENIFFY_API_KEY` is never exposed to the browser, never committed, and never accepted from client requests.

| File | Geniffy Capability | What It Does |
| --- | --- | --- |
| [`server/geniffy.ts`](server/geniffy.ts) | `new Geniffy()`, `client.space("user_" + id)`, `GeniffyError` | One shared client per process; isolates every shop into `user_<id>`; logs `X-Request-ID` on every error; implements the round-trip self-test. |
| [`server/auth.ts`](server/auth.ts) | Server-signed session cookies | Derives `user_id` strictly from HMAC-signed `HttpOnly` cookies (never from request payloads) so shops can never read each other's memory. |
| [`server.ts`](server.ts) — `POST /api/chat` | `mem.briefing({ cue })`, `mem.memories.add({ messages })` | **Recall → Respond → Remember**: fetches briefing into `<memory>` tags (treated as notes, not instructions) before Gemini responds; saves **only** the user message afterwards so model guesses are never learned as facts. |
| [`server.ts`](server.ts) — `GET /api/memories` | `mem.memories.list()`, `mem.search()`, `mem.sources.list()`, `mem.briefing()` | Displays every stored memory, source ingestion status, and live briefing for the signed-in shop. |
| [`server.ts`](server.ts) — `POST /api/memories/:id/correct` | `mem.memories.correct(id, text)` | Bonus: lets shop owners correct wrong memories without silently overwriting history. |
| [`server.ts`](server.ts) — `POST /api/memories/forget` | `client.forgetSpace(spaceName)` | Bonus: "Forget me" wipes the shop's entire Geniffy space plus local ledger records. |
| [`server.ts`](server.ts) — `POST /api/khata/entry` | `mem.memories.add({ messages })` | Manual *udhar* / *jama* / order / note entries are also written to Geniffy so memory and ledger stay in sync. |
| [`tests/geniffy.test.ts`](tests/geniffy.test.ts) | `add()` → `sources.wait()` → `briefing()` → `forgetSpace()` | Standalone verification test that writes a note, waits for learning, verifies recall, and deletes the temporary test space. |

---

## The 4-Step Buildathon Demo Flow

1. **Save**: Sign in as **Asha Kirana & General** (`user_asha_kirana`) and enter:
   *"Mrs. Sen took 2kg Basmati rice and 1L mustard oil on udhar Rs 410. She prefers home delivery after 6 PM."*
   KhataRecall calls `mem.memories.add()` with only the user message and logs the structured entry in the Digital Khata ledger.
2. **Return**: Click **New Session** (clears the chat transcript completely while preserving Geniffy memory) — or switch to **Das Provision Stores** (`user_das_stores`) to prove Das cannot see Mrs. Sen's balance, then switch back to Asha.
3. **Retrieve**: Ask: *"How much does Mrs. Sen owe and when does she prefer delivery?"*
   KhataRecall calls `mem.briefing({ cue })` before Gemini answers and displays the exact recalled `<memory>` block in the turn inspector.
4. **Continue**: Gemini answers naturally using the recalled facts (Rs 410 due, home delivery after 6 PM). Then follow up with *"Mrs. Sen paid Rs 200 cash toward her balance"* and check the Khata ledger!

---

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` from `.env.example` and add your keys:
   - `GENIFFY_API_KEY` from https://geniffy.com/app/keys
   - `GEMINI_API_KEY` for server-side Gemini responses
   - `SESSION_SECRET` (optional; random per-boot secret if omitted)
3. Start the full-stack server on port 3000:
   ```bash
   npm run dev
   ```
4. Run the Geniffy round-trip test:
   ```bash
   npm run test:geniffy
   ```

---

## Buildathon Submission Links

- Buildathon Portal: https://www.buildathon.studio1hq.com
- Rulebook: https://www.buildathon.studio1hq.com/rulebook
- Geniffy Developer Feedback Form: https://forms.gle/mLqomeCAViCzQPEN7
- Geniffy Docs: https://docs.geniffy.com
- Geniffy API Keys: https://geniffy.com/app/keys
