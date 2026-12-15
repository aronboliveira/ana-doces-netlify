import {
  TELEMETRY_DEPTHS,
  TELEMETRY_LIMITS,
  TELEMETRY_MODALS,
  TELEMETRY_TARGETS,
  parseTelemetryUtcDay,
  telemetryBatchPrefix,
  type TelemetryDepth,
  type TelemetryModal,
  type TelemetryTarget,
} from "../../src/telemetry/contract.ts";
import { parseTelemetryBatch } from "../../src/telemetry/validation.ts";

const DAY_MS = 86_400_000;
const REPORT_BATCH_LIMIT = 2_000;
const REPORT_TIME_LIMIT_MS = 20_000;

export interface TelemetryReadStore {
  list(options: {
    prefix: string;
    paginate: true;
  }): AsyncIterable<{ blobs: Array<{ key: string }> }>;
  get(key: string, options: { type: "json" }): Promise<unknown>;
}

type Options = Readonly<{
  now?: () => number;
  maxBatches?: number;
  budgetMs?: number;
}>;

export function isTelemetryReportDayAllowed(
  day: string,
  now = Date.now(),
): boolean {
  const value = parseTelemetryUtcDay(day);
  const today = Math.floor(now / DAY_MS) * DAY_MS;
  const firstRetainedDay = today - (TELEMETRY_LIMITS.retentionDays - 1) * DAY_MS;
  return Number.isFinite(value) && value <= today && value >= firstRetainedDay;
}

export async function buildTelemetryReport(
  store: TelemetryReadStore,
  day: string,
  options: Options = {},
) {
  const now = options.now ?? Date.now;
  const maxBatches = options.maxBatches ?? REPORT_BATCH_LIMIT;
  const deadline = now() + (options.budgetMs ?? REPORT_TIME_LIMIT_MS);
  const counts = {
    session_started: 0,
    element_activated: 0,
    scroll_depth_reached: 0,
    modal_opened: 0,
    modal_closed: 0,
  };
  const targets = Object.fromEntries(
    TELEMETRY_TARGETS.map(target => [target, 0]),
  ) as Record<TelemetryTarget, number>;
  const scrollDepth = Object.fromEntries(
    TELEMETRY_DEPTHS.map(depth => [depth, 0]),
  ) as Record<TelemetryDepth, number>;
  const modals = Object.fromEntries(
    TELEMETRY_MODALS.map(modal => [
      modal,
      { opened: 0, closed: 0, totalDurationMs: 0, averageDurationMs: 0 },
    ]),
  ) as Record<
    TelemetryModal,
    {
      opened: number;
      closed: number;
      totalDurationMs: number;
      averageDurationMs: number;
    }
  >;
  const products: Record<string, number> = {};
  const sessions = new Set<string>();
  const visitSessions = new Set<string>();
  let batches = 0;

  for await (const page of store.list({
    prefix: telemetryBatchPrefix(day),
    paginate: true,
  })) {
    for (const { key } of page.blobs) {
      if (batches >= maxBatches || now() > deadline)
        throw new Error("report_budget_exceeded");
      const raw = await store.get(key, { type: "json" });
      const batch = parseTelemetryBatch(raw);
      if (!batch || batch.day !== day) throw new Error("incomplete_report");
      batches++;
      sessions.add(batch.sessionId);

      for (const event of batch.events) {
        counts[event.type]++;
        if (event.type === "session_started") visitSessions.add(batch.sessionId);
        if (event.type === "element_activated") {
          targets[event.target]++;
          if (event.target === "product-card" && event.itemId)
            products[event.itemId] = (products[event.itemId] ?? 0) + 1;
        }
        if (event.type === "scroll_depth_reached") scrollDepth[event.depthPct]++;
        if (event.type === "modal_opened") modals[event.modalId].opened++;
        if (event.type === "modal_closed") {
          modals[event.modalId].closed++;
          modals[event.modalId].totalDurationMs += event.durationMs;
        }
      }
    }
  }

  for (const modal of TELEMETRY_MODALS) {
    const value = modals[modal];
    value.averageDurationMs = value.closed
      ? Math.round(value.totalDurationMs / value.closed)
      : 0;
  }
  return {
    day,
    generatedAt: new Date(now()).toISOString(),
    batches,
    visits: visitSessions.size,
    observedSessions: sessions.size,
    totalEvents: Object.values(counts).reduce((sum, value) => sum + value, 0),
    counts,
    targets,
    products,
    scrollDepth,
    modals,
  };
}
