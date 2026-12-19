import "dotenv/config";
import { runGeniffyRoundTripTest } from "../server/geniffy.ts";

async function main() {
  console.log("Running Geniffy Path 1 round-trip test (save -> wait -> briefing -> forgetSpace)...");
  const result = await runGeniffyRoundTripTest();
  for (const step of result.steps) {
    console.log(`[${step.status.toUpperCase()}] ${step.step} (${step.durationMs}ms): ${step.detail}`);
  }
  if (!result.ok) {
    console.error("Geniffy round-trip test FAILED.");
    process.exit(1);
  }
  console.log("Geniffy round-trip test PASSED.");
}

main().catch((err) => {
  console.error("Test crashed:", err);
  process.exit(1);
});
