import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { TELEMETRY_STORE } from "../../src/telemetry/contract.ts";
import { cleanupTelemetryRetention } from "../lib/telemetry-retention.ts";

export default async function retention(): Promise<void> {
  // Scope telemetry_enabled to production; CONTEXT is build-time metadata.
  if (process.env.telemetry_enabled !== "1") return;
  const store = getStore({ name: TELEMETRY_STORE, consistency: "strong" });
  const result = await cleanupTelemetryRetention(store);
  // Aggregate operational counters only: no event contents, keys or session IDs.
  console.info(
    `Telemetry retention: scanned=${result.scanned} deleted=${result.deleted} complete=${result.complete}`,
  );
}

export const config: Config = { schedule: "@daily" };
