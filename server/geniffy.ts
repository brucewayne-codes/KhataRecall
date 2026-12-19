import {
  APIConnectionError,
  AuthenticationError,
  BadRequestError,
  Geniffy,
  GeniffyError,
  NotFoundError,
  RateLimitError,
  UsageLimitError,
} from "geniffy";

export const EMPTY_MEMORY_FALLBACK = "Nothing is known about this user yet.";

// One shared Geniffy client per process.
// Never call memory methods directly on this root client — always bind to client.space(`user_${userId}`).
let sharedClient: Geniffy | null = null;
let cachedKey = "";

export function isGeniffyConfigured(): boolean {
  return Boolean(process.env.GENIFFY_API_KEY && process.env.GENIFFY_API_KEY.trim().length > 0);
}

export function getGeniffyClient(): Geniffy {
  const apiKey = process.env.GENIFFY_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingGeniffyKeyError(
      "GENIFFY_API_KEY is not configured on the server. Create a key at https://geniffy.com/app/keys and add it to your environment secrets.",
    );
  }
  if (!sharedClient || cachedKey !== apiKey) {
    sharedClient = new Geniffy({ apiKey });
    cachedKey = apiKey;
  }
  return sharedClient;
}

export class MissingGeniffyKeyError extends Error {
  readonly status = 503;
  readonly code = "GENIFFY_KEY_MISSING";
  constructor(message: string) {
    super(message);
    this.name = "MissingGeniffyKeyError";
  }
}

export function userSpaceName(userId: string): string {
  // Space names strictly derived from server-verified user IDs.
  const safe = userId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
  return `user_${safe}`;
}

export function getUserSpace(userId: string) {
  return getGeniffyClient().space(userSpaceName(userId));
}

export interface FormattedGeniffyError {
  status: number;
  code: string;
  message: string;
  requestId?: string;
}

export function formatAndLogGeniffyError(operation: string, err: unknown): FormattedGeniffyError {
  if (err instanceof MissingGeniffyKeyError) {
    console.warn(`[geniffy] ${operation} skipped: missing GENIFFY_API_KEY`);
    return {
      status: 503,
      code: err.code,
      message: err.message,
    };
  }

  if (err instanceof GeniffyError) {
    const requestId = err.requestId;
    console.error(
      `[geniffy] ${operation} failed (${err.name}, status=${err.status ?? "n/a"}, X-Request-ID=${requestId ?? "none"}): ${err.message}`,
    );

    if (err instanceof AuthenticationError) {
      return {
        status: 401,
        code: "GENIFFY_AUTH_FAILED",
        message: "Geniffy rejected the server GENIFFY_API_KEY. Verify the key at https://geniffy.com/app/keys.",
        requestId,
      };
    }
    if (err instanceof RateLimitError) {
      return {
        status: 429,
        code: "GENIFFY_RATE_LIMIT",
        message: "Geniffy rate limit reached. Please retry in a few seconds.",
        requestId,
      };
    }
    if (err instanceof UsageLimitError) {
      return {
        status: 402,
        code: "GENIFFY_USAGE_LIMIT",
        message: "Geniffy monthly usage limit reached on this account.",
        requestId,
      };
    }
    if (err instanceof NotFoundError) {
      return {
        status: 404,
        code: "GENIFFY_NOT_FOUND",
        message: err.message || "Requested Geniffy memory or source was not found.",
        requestId,
      };
    }
    if (err instanceof BadRequestError) {
      return {
        status: 400,
        code: "GENIFFY_BAD_REQUEST",
        message: err.message || "Invalid request sent to Geniffy.",
        requestId,
      };
    }
    if (err instanceof APIConnectionError) {
      return {
        status: 502,
        code: "GENIFFY_CONNECTION_ERROR",
        message: "Could not reach Geniffy servers. Check network connectivity and try again.",
        requestId,
      };
    }

    return {
      status: err.status && err.status >= 400 && err.status < 600 ? err.status : 502,
      code: err.code || "GENIFFY_ERROR",
      message: err.message || "Geniffy API returned an unexpected error.",
      requestId,
    };
  }

  const message = err instanceof Error ? err.message : "Unknown Geniffy error";
  console.error(`[geniffy] ${operation} unexpected error:`, message);
  return {
    status: 500,
    code: "GENIFFY_UNEXPECTED_ERROR",
    message,
  };
}

export interface RoundTripStep {
  step: "save" | "wait" | "retrieve" | "forget";
  status: "passed" | "failed";
  detail: string;
  durationMs: number;
}

export async function runGeniffyRoundTripTest(): Promise<{
  ok: boolean;
  space: string;
  sourceId: string | null;
  briefingPreview: string;
  steps: RoundTripStep[];
}> {
  const client = getGeniffyClient();
  const testSpace = `user_selftest_${Date.now()}`;
  const mem = client.space(testSpace);
  const steps: RoundTripStep[] = [];
  const marker = `KhataRecall check ${Date.now().toString(36)}`;
  const noteText = `Self-test customer Subir Ghosh owes 425 rupees for 5kg Atta and prefers delivery before 7 PM. Ref ${marker}.`;

  let sourceId: string | null = null;
  let briefingPreview = "";
  let passed = false;

  try {
    // 1. Save a test note
    const t0 = Date.now();
    const source = await mem.memories.add({
      text: noteText,
      title: "KhataRecall round-trip self-test",
      labels: { channel: "khata-selftest" },
    });
    sourceId = source.id;
    steps.push({
      step: "save",
      status: "passed",
      detail: `Saved test note to ${testSpace} (source ${source.id}).`,
      durationMs: Date.now() - t0,
    });

    // 2. Wait for Geniffy learning pipeline
    const t1 = Date.now();
    const learned = await mem.sources.wait(source.id, { timeoutMs: 65000 });
    steps.push({
      step: "wait",
      status: learned.status === "failed" ? "failed" : "passed",
      detail: `Source finished with status "${learned.status}" (${learned.facts ?? 0} facts extracted).`,
      durationMs: Date.now() - t1,
    });

    // 3. Verify briefing retrieves the note
    const t2 = Date.now();
    const briefing = await mem.briefing({ cue: "How much does Subir Ghosh owe?" });
    briefingPreview = briefing || "";
    const lower = briefingPreview.toLowerCase();
    const found = lower.includes("subir") || lower.includes("425") || lower.includes("atta");
    steps.push({
      step: "retrieve",
      status: found ? "passed" : "failed",
      detail: found
        ? "Briefing successfully recalled Subir Ghosh credit and item details."
        : "Briefing returned without the expected test details.",
      durationMs: Date.now() - t2,
    });
    passed = found;
  } finally {
    // 4. Always erase the temporary test space
    const t3 = Date.now();
    try {
      await client.forgetSpace(testSpace);
      steps.push({
        step: "forget",
        status: "passed",
        detail: `Erased temporary space ${testSpace}.`,
        durationMs: Date.now() - t3,
      });
    } catch (cleanupErr) {
      const msg = cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
      steps.push({
        step: "forget",
        status: "failed",
        detail: `Cleanup failed for ${testSpace}: ${msg}`,
        durationMs: Date.now() - t3,
      });
      passed = false;
    }
  }

  return {
    ok: passed,
    space: testSpace,
    sourceId,
    briefingPreview,
    steps,
  };
}
