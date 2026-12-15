import {
  TELEMETRY_PRODUCT_IDS,
  TELEMETRY_PRODUCT_ID_SET,
  TELEMETRY_PRODUCT_IDS as APPROVED_IDS,
  TELEMETRY_LIMITS,
  parseTelemetryUtcDay,
  telemetryBatchKey,
  telemetryProductId,
  telemetryUtcDay,
} from "src/telemetry/contract";
import { ANA_DOCES_CATALOG } from "src/data/productCatalog";

describe("telemetry contract", () => {
  test("approves exactly the product IDs derived from the live catalog", () => {
    const catalogIds = ANA_DOCES_CATALOG.map(([name]) =>
      telemetryProductId(name)
    );
    expect(new Set(catalogIds).size).toBe(catalogIds.length);
    expect([...catalogIds].sort()).toEqual([...APPROVED_IDS].sort());
    expect(TELEMETRY_PRODUCT_IDS).toHaveLength(11);
  });

  test("normalizes accents, punctuation and brand symbols", () => {
    expect(telemetryProductId("Geleias artesanais (Frutas da época)")).toBe(
      "geleias-artesanais-frutas-da-epoca"
    );
    expect(telemetryProductId("Ferrero Rocher®")).toBe("ferrero-rocher");
  });

  test("uses UTC date prefixes and rejects impossible dates", () => {
    const day = telemetryUtcDay(Date.UTC(2026, 11, 14, 23, 59));
    expect(day).toBe("2026-12-14");
    expect(
      telemetryBatchKey(day, "123e4567-e89b-42d3-a456-426614174000")
    ).toBe(
      "v1/batches/2026-12-14/123e4567-e89b-42d3-a456-426614174000.json"
    );
    expect(parseTelemetryUtcDay("2026-02-30")).toBeNaN();
    expect(parseTelemetryUtcDay("14/12/2026")).toBeNaN();
  });

  test("keeps operational limits bounded", () => {
    expect(TELEMETRY_LIMITS.maxEvents).toBeLessThanOrEqual(
      TELEMETRY_LIMITS.maxBuffered
    );
    expect(TELEMETRY_LIMITS.maxBytes).toBeLessThan(64 * 1024);
    expect(TELEMETRY_LIMITS.retentionDays).toBe(30);
  });
});

