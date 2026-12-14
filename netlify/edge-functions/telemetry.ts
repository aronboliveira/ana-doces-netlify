import type { Config } from "@netlify/edge-functions";
import { getStore } from "@netlify/blobs";
import { TELEMETRY_STORE } from "../../src/telemetry/contract";
import { ingestTelemetryRequest } from "../lib/telemetry-ingest";

export default async (request: Request): Promise<Response> => {
  const enabled =
    Netlify.env.get("telemetry_enabled") === "1" &&
    Netlify.env.get("CONTEXT") === "production";
  return ingestTelemetryRequest(request, {
    enabled,
    store: () => getStore(TELEMETRY_STORE),
  });
};

export const config: Config = { path: "/api/telemetry" };
