/** @jest-environment node */
import {
  buildTelemetryReport,
  isTelemetryReportDayAllowed,
  type TelemetryReadStore,
} from "../../../netlify/lib/telemetry-report";
import { cleanupTelemetryRetention } from "../../../netlify/lib/telemetry-retention";
import report from "../../../netlify/functions-src/telemetry-report";
import { telemetryBatchKey, type TelemetryBatch } from "src/telemetry/contract";

const NOW = Date.UTC(2026, 11, 14, 12);
const IDS = {
  batch1: "123e4567-e89b-42d3-a456-426614174000",
  batch2: "123e4567-e89b-42d3-a456-426614174001",
  batch3: "123e4567-e89b-42d3-a456-426614174002",
  session1: "123e4567-e89b-42d3-a456-426614174010",
  session2: "123e4567-e89b-42d3-a456-426614174011",
};
const batch = (
  batchId: string,
  sessionId: string,
  events: TelemetryBatch["events"],
  day = "2026-12-14",
): TelemetryBatch => ({
  schemaVersion: 1,
  batchId,
  sessionId,
  day,
  events,
});

class MemoryStore implements TelemetryReadStore {
  constructor(readonly values = new Map<string, unknown>()) {}
  async *list({ prefix }: { prefix: string; paginate: true }) {
    yield {
      blobs: [...this.values.keys()]
        .filter(key => key.startsWith(prefix))
        .map(key => ({ key })),
    };
  }
  async get(key: string) {
    return this.values.get(key) ?? null;
  }
  async delete(key: string) {
    this.values.delete(key);
  }
}

function reportStore() {
  const first = batch(IDS.batch1, IDS.session1, [
    { type: "session_started" },
    {
      type: "element_activated",
      target: "product-card",
      itemId: "brownie-recheado",
      inputMethod: "pointer",
    },
    { type: "scroll_depth_reached", depthPct: 50 },
    {
      type: "modal_opened",
      modalId: "product-options",
      itemId: "brownie-recheado",
    },
    {
      type: "modal_closed",
      modalId: "product-options",
      itemId: "brownie-recheado",
      durationMs: 1000,
    },
  ]);
  const second = batch(IDS.batch2, IDS.session1, [
    {
      type: "element_activated",
      target: "whatsapp",
      inputMethod: "pointer",
    },
    { type: "scroll_depth_reached", depthPct: 100 },
  ]);
  const third = batch(IDS.batch3, IDS.session2, [
    {
      type: "element_activated",
      target: "product-card",
      itemId: "brownie-recheado",
      inputMethod: "swipe",
    },
    {
      type: "modal_closed",
      modalId: "product-options",
      itemId: "brownie-recheado",
      durationMs: 3000,
    },
  ]);
  const values = [first, second, third].map(
    item => [telemetryBatchKey(item.day, item.batchId), item] as const
  );
  return new MemoryStore(new Map(values));
}

describe("telemetry report", () => {
  test("aggregates counts, distinct visits and modal duration without IDs", async () => {
    const result = await buildTelemetryReport(
      reportStore(),
      "2026-12-14",
      { now: () => NOW }
    );
    expect(result.batches).toBe(3);
    expect(result.visits).toBe(1);
    expect(result.observedSessions).toBe(2);
    expect(result.totalEvents).toBe(9);
    expect(result.targets["product-card"]).toBe(2);
    expect(result.targets.whatsapp).toBe(1);
    expect(result.products["brownie-recheado"]).toBe(2);
    expect(result.scrollDepth[50]).toBe(1);
    expect(result.scrollDepth[100]).toBe(1);
    expect(result.modals["product-options"]).toEqual({
      opened: 1,
      closed: 2,
      totalDurationMs: 4000,
      averageDurationMs: 2000,
    });
    expect(JSON.stringify(result)).not.toContain(IDS.session1);
  });

  test("fails explicitly on corrupt records or budget exhaustion", async () => {
    await expect(
      buildTelemetryReport(reportStore(), "2026-12-14", {
        now: () => NOW,
        maxBatches: 2,
      })
    ).rejects.toThrow("report_budget_exceeded");

    const store = reportStore();
    const firstKey = store.values.keys().next().value as string;
    store.values.set(firstKey, { invalid: true });
    await expect(
      buildTelemetryReport(store, "2026-12-14", { now: () => NOW })
    ).rejects.toThrow("incomplete_report");
  });

  test("allows only dates inside the 30-day retention window", () => {
    expect(isTelemetryReportDayAllowed("2026-11-15", NOW)).toBe(true);
    expect(isTelemetryReportDayAllowed("2026-11-14", NOW)).toBe(false);
    expect(isTelemetryReportDayAllowed("2026-12-15", NOW)).toBe(false);
    expect(isTelemetryReportDayAllowed("not-a-date", NOW)).toBe(false);
  });

  test("fails closed without a valid bearer token", async () => {
    const previous = { ...process.env };
    process.env.CONTEXT = "production";
    process.env.telemetry_enabled = "1";
    delete process.env.TELEMETRY_REPORT_TOKEN;
    const request = new Request(
      "https://anadoces-menu.netlify.app/.netlify/functions/telemetry-report?day=2026-12-14"
    );
    expect((await report(request)).status).toBe(401);

    process.env.TELEMETRY_REPORT_TOKEN = "test-only-token-with-32-characters";
    expect((await report(request)).status).toBe(401);
    process.env.telemetry_enabled = "0";
    expect((await report(request)).status).toBe(404);
    process.env = previous;
  });
});

describe("telemetry retention", () => {
  const key = (day: string, id = IDS.batch1) => telemetryBatchKey(day, id);

  test("deletes only valid expired telemetry keys", async () => {
    const store = new MemoryStore(
      new Map([
        [key("2026-11-14"), {}],
        [key("2026-11-15", IDS.batch2), {}],
        [key("2026-12-14", IDS.batch3), {}],
        ["v1/batches/2026-02-30/not-a-uuid.json", {}],
        ["other-store/2026-01-01/data.json", {}],
      ])
    );
    const result = await cleanupTelemetryRetention(store, { now: () => NOW });
    expect(result).toEqual({ scanned: 3, expired: 1, deleted: 1, complete: true });
    expect(store.values.has(key("2026-11-14"))).toBe(false);
    expect(store.values.has(key("2026-11-15", IDS.batch2))).toBe(true);
    expect(store.values.has("other-store/2026-01-01/data.json")).toBe(true);
  });

  test("dry-run reports expired keys without deleting and honors budget", async () => {
    const store = new MemoryStore(new Map([[key("2026-11-14"), {}]]));
    expect(
      await cleanupTelemetryRetention(store, { now: () => NOW, dryRun: true })
    ).toEqual({ scanned: 1, expired: 1, deleted: 0, complete: true });
    expect(store.values.size).toBe(1);
    expect(
      await cleanupTelemetryRetention(store, {
        now: () => NOW,
        maxDeletions: 0,
      })
    ).toMatchObject({ deleted: 0, complete: false });
  });
});
