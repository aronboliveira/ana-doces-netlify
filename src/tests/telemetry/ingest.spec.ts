/** @jest-environment node */
import { ingestTelemetryRequest } from "../../../netlify/lib/telemetry-ingest";
import type { TelemetryBatch } from "src/telemetry/contract";

const NOW = Date.UTC(2026, 11, 14, 12);
const batch = (): TelemetryBatch => ({
  schemaVersion: 1,
  batchId: "123e4567-e89b-42d3-a456-426614174000",
  sessionId: "123e4567-e89b-42d3-a456-426614174001",
  day: "2026-12-14",
  events: [{ type: "session_started" }],
});
const request = (
  body: BodyInit | null,
  headers: Record<string, string> = {},
  method = "POST",
) =>
  new Request("https://anadoces-menu.netlify.app/api/telemetry", {
    method,
    body: method === "GET" ? null : body,
    headers: {
      origin: "https://anadoces-menu.netlify.app",
      "content-type": "text/plain;charset=UTF-8",
      ...headers,
    },
  });

function setup() {
  const setJSON = jest.fn().mockResolvedValue({ modified: true });
  const store = jest.fn(() => ({ setJSON }));
  return { setJSON, store };
}

describe("telemetry ingestion", () => {
  test("persists a valid batch once under its immutable key", async () => {
    const { setJSON, store } = setup();
    const result = await ingestTelemetryRequest(request(JSON.stringify(batch())), {
      enabled: true,
      store,
      now: () => NOW,
    });
    expect(result.status).toBe(204);
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(setJSON).toHaveBeenCalledWith(
      "v1/batches/2026-12-14/123e4567-e89b-42d3-a456-426614174000.json",
      batch(),
      { onlyIfNew: true }
    );
  });

  test("treats an existing batch ID as an idempotent retry", async () => {
    const { setJSON, store } = setup();
    setJSON.mockResolvedValue({ modified: false });
    const result = await ingestTelemetryRequest(request(JSON.stringify(batch())), {
      enabled: true,
      store,
      now: () => NOW,
    });
    expect(result.status).toBe(204);
    expect(setJSON).toHaveBeenCalledTimes(1);
  });

  test("disabled ingestion discards without constructing a store", async () => {
    const { store } = setup();
    const result = await ingestTelemetryRequest(request(null, {}, "GET"), {
      enabled: false,
      store,
    });
    expect(result.status).toBe(204);
    expect(store).not.toHaveBeenCalled();
  });

  test("enforces method, origin, Fetch Metadata and content type", async () => {
    const { store } = setup();
    expect(
      (await ingestTelemetryRequest(request(null, {}, "GET"), {
        enabled: true,
        store,
      })).status
    ).toBe(405);
    expect(
      (
        await ingestTelemetryRequest(
          request(JSON.stringify(batch()), { origin: "https://evil.example" }),
          { enabled: true, store }
        )
      ).status
    ).toBe(403);
    expect(
      (
        await ingestTelemetryRequest(
          request(JSON.stringify(batch()), {
            origin: "",
            "sec-fetch-site": "cross-site",
          }),
          { enabled: true, store }
        )
      ).status
    ).toBe(403);
    expect(
      (
        await ingestTelemetryRequest(
          request(JSON.stringify(batch()), {
            origin: "",
            "sec-fetch-site": "same-origin",
          }),
          { enabled: true, store, now: () => NOW }
        )
      ).status
    ).toBe(204);
    expect(
      (
        await ingestTelemetryRequest(
          request(JSON.stringify(batch()), { "content-type": "text/xml" }),
          { enabled: true, store }
        )
      ).status
    ).toBe(415);
  });

  test("rejects malformed and stale payloads without writing", async () => {
    const { setJSON, store } = setup();
    expect(
      (await ingestTelemetryRequest(request("not-json"), {
        enabled: true,
        store,
      })).status
    ).toBe(400);
    expect(
      (
        await ingestTelemetryRequest(
          request(JSON.stringify({ ...batch(), day: "2026-12-12" })),
          { enabled: true, store, now: () => NOW }
        )
      ).status
    ).toBe(400);
    expect(setJSON).not.toHaveBeenCalled();
  });

  test("enforces the byte cap from the stream, not Content-Length", async () => {
    const { setJSON, store } = setup();
    const result = await ingestTelemetryRequest(
      request(" ".repeat(9000), { "content-length": "1" }),
      { enabled: true, store }
    );
    expect(result.status).toBe(413);
    expect(setJSON).not.toHaveBeenCalled();
  });

  test("returns 503 when storage fails", async () => {
    const { setJSON, store } = setup();
    setJSON.mockRejectedValue(new Error("unavailable"));
    const result = await ingestTelemetryRequest(request(JSON.stringify(batch())), {
      enabled: true,
      store,
      now: () => NOW,
    });
    expect(result.status).toBe(503);
  });
});
