import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { TELEMETRY_STORE } from "../../src/telemetry/contract";
import { cleanupTelemetryRetention } from "../lib/telemetry-retention";

export default async function retention(): Promise<void> {
  if (
    process.env.CONTEXT !== "production" ||
    process.env.telemetry_enabled !== "1"
  )
    return;
  const store = getStore({ name: TELEMETRY_STORE, consistency: "strong" });
  const result = await cleanupTelemetryRetention(store);
  // Aggregate operational counters only: no event contents, keys or session IDs.
  console.info(
    `Telemetry retention: scanned=${result.scanned} deleted=${result.deleted} complete=${result.complete}`,
  );
}

export const config: Config = { schedule: "@daily" };
