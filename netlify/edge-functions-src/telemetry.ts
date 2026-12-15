import type { Config } from "@netlify/edge-functions";
import { getStore } from "@netlify/blobs";
import { TELEMETRY_STORE } from "../../src/telemetry/contract.ts";
import { ingestTelemetryRequest } from "../lib/telemetry-ingest.ts";

export default async (request: Request): Promise<Response> => {
  // Scope this variable to production in Netlify. CONTEXT is guaranteed at
  // build time, not necessarily exposed to the Edge runtime.
  const enabled = Netlify.env.get("telemetry_enabled") === "1";
  return ingestTelemetryRequest(request, {
    enabled,
    store: () => getStore(TELEMETRY_STORE),
    origin: Netlify.env.get("TELEMETRY_ORIGIN") ?? undefined,
  });
};

export const config: Config = { path: "/api/telemetry" };
