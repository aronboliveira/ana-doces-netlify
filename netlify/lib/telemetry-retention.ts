import {
  TELEMETRY_LIMITS,
  parseTelemetryUtcDay,
} from "../../src/telemetry/contract.ts";
import { isTelemetryUuid } from "../../src/telemetry/validation.ts";
import type { TelemetryReadStore } from "./telemetry-report.ts";

const DAY_MS = 86_400_000;
const KEY =
  /^v1\/batches\/(\d{4}-\d{2}-\d{2})\/([0-9a-f-]+)\.json$/;

export interface TelemetryRetentionStore extends TelemetryReadStore {
  delete(key: string): Promise<void>;
}

type Options = Readonly<{
  now?: () => number;
  dryRun?: boolean;
  maxDeletions?: number;
  budgetMs?: number;
}>;

/** Deletes only validated, expired telemetry keys. Unknown keys are left
 * untouched; an interrupted run reports incomplete and resumes next day. */
export async function cleanupTelemetryRetention(
  store: TelemetryRetentionStore,
  options: Options = {},
) {
  const now = options.now ?? Date.now;
  const dryRun = options.dryRun ?? false;
  const maxDeletions = options.maxDeletions ?? 2_000;
  const deadline = now() + (options.budgetMs ?? 20_000);
  const today = Math.floor(now() / DAY_MS) * DAY_MS;
  const cutoff = today - (TELEMETRY_LIMITS.retentionDays - 1) * DAY_MS;
  let scanned = 0;
  let expired = 0;
  let deleted = 0;
  let complete = true;

  for await (const page of store.list({
    prefix: "v1/batches/",
    paginate: true,
  })) {
    for (const { key } of page.blobs) {
      if (now() > deadline || deleted >= maxDeletions) {
        complete = false;
        return { scanned, expired, deleted, complete };
      }
      const match = KEY.exec(key);
      if (!match || !isTelemetryUuid(match[2])) continue;
      scanned++;
      const day = parseTelemetryUtcDay(match[1]);
      if (!Number.isFinite(day) || day >= cutoff) continue;
      expired++;
      if (dryRun) continue;
      await store.delete(key);
      deleted++;
    }
  }
  return { scanned, expired, deleted, complete };
}
