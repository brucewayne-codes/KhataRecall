export interface PublicUser {
  id: string;
  email: string;
  shopName: string;
  ownerName: string;
  neighborhood: string;
  spaceName: string;
}

export interface DemoShop {
  id: string;
  email: string;
  shopName: string;
  ownerName: string;
  neighborhood: string;
}

export type LedgerEntryType = "udhar" | "jama" | "order" | "note";

export interface LedgerEntry {
  id: string;
  userId: string;
  customer: string;
  type: LedgerEntryType;
  amount: number;
  items: string;
  dueDate: string;
  rawText: string;
  sourceId: string | null;
  createdAt: string;
}

export interface CustomerSummary {
  customer: string;
  udharTotal: number;
  jamaTotal: number;
  balanceDue: number;
  entryCount: number;
  lastActivity: string;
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

export interface GeniffyMemory {
  id: number;
  text: string;
  kind: string;
  about?: string | null;
  status: string;
  learned_at?: string | null;
  said_at?: string | null;
  date?: string | null;
  source?: {
    id: string | null;
    kind: string;
    title: string;
  } | null;
}

export interface GeniffySource {
  id: string;
  kind: string;
  title: string;
  status: string;
  error?: string | null;
  facts?: number | null;
  added_at?: string | null;
}

export interface RoundTripStep {
  step: "save" | "wait" | "retrieve" | "forget";
  status: "passed" | "failed";
  detail: string;
  durationMs: number;
}

export interface RoundTripResult {
  ok: boolean;
  space?: string;
  sourceId?: string | null;
  briefingPreview?: string;
  steps?: RoundTripStep[];
  error?: string;
  requestId?: string;
}
