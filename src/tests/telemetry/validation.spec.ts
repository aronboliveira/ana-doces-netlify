import {
  TELEMETRY_LIMITS,
  type TelemetryBatch,
} from "src/telemetry/contract";
import {
  isFreshTelemetryDay,
  parseTelemetryBatch,
  telemetryBatchBytes,
} from "src/telemetry/validation";

const batch = (
  events: TelemetryBatch["events"] = [{ type: "session_started" }]
): TelemetryBatch => ({
  schemaVersion: 1,
  batchId: "123e4567-e89b-42d3-a456-426614174000",
  sessionId: "123e4567-e89b-42d3-a456-426614174001",
  day: "2026-12-14",
  events,
});

describe("telemetry validation", () => {
  test("accepts every approved event shape", () => {
    const events: TelemetryBatch["events"] = [
      { type: "session_started" },
      {
        type: "element_activated",
        target: "product-card",
        itemId: "brownie-recheado",
        inputMethod: "swipe",
      },
      {
        type: "element_activated",
        target: "whatsapp",
        inputMethod: "pointer",
      },
      { type: "scroll_depth_reached", depthPct: 90 },
      {
        type: "modal_opened",
        modalId: "product-options",
        itemId: "brownie-recheado",
      },
      {
        type: "modal_closed",
        modalId: "product-options",
        itemId: "brownie-recheado",
        durationMs: 1234,
      },
      { type: "modal_opened", modalId: "infos" },
      { type: "modal_closed", modalId: "infos", durationMs: 0 },
    ];
    expect(parseTelemetryBatch(batch(events))).toEqual(batch(events));
  });

  test.each([
    ["unknown event", { type: "text_entered", text: "secret" }],
    ["free-form product", {
      type: "element_activated",
      target: "product-card",
      itemId: "user typed text",
      inputMethod: "pointer",
    }],
    ["item on a non-product action", {
      type: "element_activated",
      target: "whatsapp",
      itemId: "brownie-recheado",
      inputMethod: "pointer",
    }],
    ["raw scroll offset", { type: "scroll_depth_reached", depthPct: 63 }],
    ["unbounded duration", {
      type: "modal_closed",
      modalId: "infos",
      durationMs: TELEMETRY_LIMITS.maxDurationMs + 1,
    }],
    ["unknown modal", { type: "modal_opened", modalId: "other" }],
  ])("rejects %s", (_label, event) => {
    expect(parseTelemetryBatch(batch([event as never]))).toBeNull();
  });

  test("rejects malformed envelopes and oversized batches", () => {
    expect(parseTelemetryBatch(null)).toBeNull();
    expect(parseTelemetryBatch(batch([]))).toBeNull();
    expect(
      parseTelemetryBatch({
        ...batch(),
        sessionId: "not-a-uuid",
      })
    ).toBeNull();
    expect(
      parseTelemetryBatch(
        batch(Array.from({ length: 21 }, () => ({ type: "session_started" })))
      )
    ).toBeNull();
  });

  test("reconstructs approved fields instead of retaining sensitive extras", () => {
    const parsed = parseTelemetryBatch({
      ...batch([{ type: "session_started" }]),
      ip: "192.0.2.1",
      userAgent: "private",
      events: [
        {
          type: "session_started",
          search: "private search",
          href: "https://example.test/private",
        },
      ],
    });
    expect(parsed).toEqual(batch());
    expect(JSON.stringify(parsed)).not.toMatch(/private|192\.0\.2\.1/);
  });

  test("accepts today and yesterday for ingestion, not older or future days", () => {
    const now = Date.UTC(2026, 11, 14, 12);
    expect(isFreshTelemetryDay("2026-12-14", now)).toBe(true);
    expect(isFreshTelemetryDay("2026-12-13", now)).toBe(true);
    expect(isFreshTelemetryDay("2026-12-12", now)).toBe(false);
    expect(isFreshTelemetryDay("2026-12-15", now)).toBe(false);
  });

  test("measures serialized UTF-8 bytes", () => {
    expect(telemetryBatchBytes(batch())).toBeGreaterThan(0);
    expect(telemetryBatchBytes(batch())).toBeLessThan(
      TELEMETRY_LIMITS.maxBytes
    );
  });
});
