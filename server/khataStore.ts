import fs from "fs";
import path from "path";

export type LedgerEntryType = "udhar" | "jama" | "order" | "note";

export interface LedgerEntry {
  id: string;
  userId: string;
  customer: string;
  type: LedgerEntryType;
  amount: number; // INR; 0 for pure notes or unpriced orders
  items: string;
  dueDate: string;
  rawText: string;
  sourceId: string | null;
  createdAt: string;
}

export interface ChatMessageRecord {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  memoryBriefingUsed?: string;
  memorySavedSourceId?: string | null;
  memorySavedError?: string | null;
  memoryRequestId?: string | null;
  ledgerEntryId?: string | null;
}

interface StoreShape {
  ledger: LedgerEntry[];
  chats: Record<string, { sessionId: string; messages: ChatMessageRecord[] }>;
}

const DATA_DIR = path.resolve(process.cwd(), ".data");
const STORE_FILE = path.join(DATA_DIR, "khata-store.json");

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore(): StoreShape {
  ensureDir();
  if (!fs.existsSync(STORE_FILE)) {
    return { ledger: [], chats: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as StoreShape;
    return {
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
      chats: parsed.chats && typeof parsed.chats === "object" ? parsed.chats : {},
    };
  } catch {
    return { ledger: [], chats: {} };
  }
}

function saveStore(store: StoreShape): void {
  ensureDir();
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), "utf8");
}

export function getShopLedger(userId: string): LedgerEntry[] {
  return loadStore()
    .ledger.filter((entry) => entry.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addLedgerEntry(entry: Omit<LedgerEntry, "id" | "createdAt">): LedgerEntry {
  const store = loadStore();
  const created: LedgerEntry = {
    ...entry,
    id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  store.ledger.push(created);
  saveStore(store);
  return created;
}

export function getCustomerSummary(userId: string): Array<{
  customer: string;
  udharTotal: number;
  jamaTotal: number;
  balanceDue: number;
  entryCount: number;
  lastActivity: string;
}> {
  const entries = getShopLedger(userId);
  const map = new Map<
    string,
    {
      customer: string;
      udharTotal: number;
      jamaTotal: number;
      entryCount: number;
      lastActivity: string;
    }
  >();

  for (const e of entries) {
    const key = e.customer.trim().toLowerCase();
    if (!key) continue;
    const existing = map.get(key) ?? {
      customer: e.customer.trim(),
      udharTotal: 0,
      jamaTotal: 0,
      entryCount: 0,
      lastActivity: e.createdAt,
    };
    if (e.type === "udhar") existing.udharTotal += e.amount;
    if (e.type === "jama") existing.jamaTotal += e.amount;
    existing.entryCount += 1;
    if (e.createdAt > existing.lastActivity) existing.lastActivity = e.createdAt;
    map.set(key, existing);
  }

  return Array.from(map.values())
    .map((row) => ({
      ...row,
      balanceDue: Math.max(0, row.udharTotal - row.jamaTotal),
    }))
    .sort((a, b) => b.balanceDue - a.balanceDue || b.lastActivity.localeCompare(a.lastActivity));
}

export function getShopChat(userId: string): { sessionId: string; messages: ChatMessageRecord[] } {
  const store = loadStore();
  return store.chats[userId] ?? { sessionId: `sess_${Date.now()}`, messages: [] };
}

export function appendChatMessages(userId: string, messages: ChatMessageRecord[]): void {
  const store = loadStore();
  const current = store.chats[userId] ?? { sessionId: `sess_${Date.now()}`, messages: [] };
  current.messages.push(...messages);
  // Cap local display transcript to last 80 turns per shop
  if (current.messages.length > 80) {
    current.messages = current.messages.slice(-80);
  }
  store.chats[userId] = current;
  saveStore(store);
}

export function resetShopChatSession(userId: string): { sessionId: string; messages: [] } {
  const store = loadStore();
  const next = { sessionId: `sess_${Date.now()}`, messages: [] as [] };
  store.chats[userId] = next;
  saveStore(store);
  return next;
}

export function clearShopData(userId: string): void {
  const store = loadStore();
  store.ledger = store.ledger.filter((entry) => entry.userId !== userId);
  delete store.chats[userId];
  saveStore(store);
}
