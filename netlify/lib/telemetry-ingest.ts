import {
  TELEMETRY_LIMITS,
  TELEMETRY_ORIGIN,
  telemetryBatchKey,
  type TelemetryBatch,
} from "../../src/telemetry/contract.ts";
import {
  isFreshTelemetryDay,
  parseTelemetryBatch,
} from "../../src/telemetry/validation.ts";

export interface TelemetryWriteStore {
  setJSON(
    key: string,
    value: TelemetryBatch,
    options: { onlyIfNew: true },
  ): Promise<{ modified: boolean }>;
}

type IngestOptions = Readonly<{
  enabled: boolean;
  store: () => TelemetryWriteStore;
  now?: () => number;
  /** Server-only override for isolated Netlify Dev tests. */
  origin?: string;
}>;

const reply = (status: number, allow?: string) =>
  new Response(null, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(allow ? { Allow: allow } : {}),
    },
  });

/** Reads the actual UTF-8 stream rather than trusting Content-Length. */
async function readBounded(req: Request): Promise<string | null> {
  if (!req.body) return null;
  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      bytes += value.byteLength;
      if (bytes > TELEMETRY_LIMITS.maxBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function ingestTelemetryRequest(
  req: Request,
  options: IngestOptions,
): Promise<Response> {
  if (!options.enabled) return reply(204);
  if (req.method !== "POST") return reply(405, "POST");
  const expectedOrigin = options.origin ?? TELEMETRY_ORIGIN;
  if (new URL(req.url).origin !== expectedOrigin) return reply(403);

  const origin = req.headers.get("origin");
  const fetchSite = req.headers.get("sec-fetch-site");
  // Origin is checked when present. The narrow Fetch Metadata fallback covers
  // browsers that omit Origin on same-origin Beacon requests.
  if (origin ? origin !== expectedOrigin : fetchSite !== "same-origin")
    return reply(403);

  const type = req.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();
  if (type !== "text/plain" && type !== "application/json") return reply(415);
  if (Number(req.headers.get("content-length")) > TELEMETRY_LIMITS.maxBytes)
    return reply(413);

  let input: unknown;
  try {
    const body = await readBounded(req);
    if (body === null) return reply(413);
    input = JSON.parse(body) as unknown;
  } catch {
    return reply(400);
  }
  const batch = parseTelemetryBatch(input);
  if (!batch || !isFreshTelemetryDay(batch.day, options.now?.())) return reply(400);

  try {
    // Lazy construction means disabled/invalid requests never touch Blob APIs.
    await options.store().setJSON(
      telemetryBatchKey(batch.day, batch.batchId),
      batch,
      { onlyIfNew: true },
    );
    // An existing key is also a 204: it is an idempotent retry, and the first
    // valid write always wins (the SDK reports modified=false in that case).
    return reply(204);
  } catch {
    return reply(503);
  }
}
