import {
  flushTelemetry,
  startTelemetry,
  stopTelemetry,
  trackTelemetryEvent,
} from "src/telemetry/service";
import {
  disposeTelemetryConsent,
  refreshTelemetryConsent,
  setTelemetryPreferences,
  TELEMETRY_SESSION_KEY,
  type TelemetryCategoryPreferences,
} from "src/telemetry/consent";
import type { TelemetryBatch } from "src/telemetry/contract";

jest.mock("src/config/telemetry", () => ({
  telemetryBrowserEnabled: true,
}));

const ALL: TelemetryCategoryPreferences = {
  visits: true,
  interactions: true,
  scroll: true,
  modals: true,
};
const response = (status: number, headers: Record<string, string> = {}) =>
  ({
    status,
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
  }) as Response;
const fetchMock = jest.fn();
const beaconMock = jest.fn();
const originalFetch = global.fetch;

function sentBatch(call = 0): TelemetryBatch {
  const init = fetchMock.mock.calls[call][1] as RequestInit;
  return JSON.parse(String(init.body)) as TelemetryBatch;
}

beforeEach(() => {
  jest.useFakeTimers({ now: Date.UTC(2026, 11, 14, 12) });
  localStorage.clear();
  sessionStorage.clear();
  refreshTelemetryConsent();
  setTelemetryPreferences(ALL);
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(response(204));
  beaconMock.mockReset();
  beaconMock.mockReturnValue(true);
  Object.defineProperty(navigator, "sendBeacon", {
    configurable: true,
    value: beaconMock,
  });
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    value: true,
  });
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: "visible",
  });
  global.fetch = fetchMock as typeof fetch;
});

afterEach(() => {
  stopTelemetry();
  disposeTelemetryConsent();
  global.fetch = originalFetch;
  jest.useRealTimers();
});

describe("telemetry service", () => {
  test("starts once, counts one visit and sends no empty batch", async () => {
    startTelemetry();
    startTelemetry();
    expect(fetchMock).not.toHaveBeenCalled();

    await flushTelemetry();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentBatch().events).toEqual([{ type: "session_started" }]);
    expect(sessionStorage.getItem(TELEMETRY_SESSION_KEY)).toBe(
      sentBatch().sessionId
    );

    await flushTelemetry();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("honors category choices without creating a visit event", async () => {
    setTelemetryPreferences({
      visits: false,
      interactions: true,
      scroll: false,
      modals: false,
    });
    startTelemetry();
    trackTelemetryEvent({
      type: "element_activated",
      target: "product-card",
      itemId: "brownie-recheado",
      inputMethod: "pointer",
    });
    trackTelemetryEvent({ type: "scroll_depth_reached", depthPct: 50 });

    await flushTelemetry();
    expect(sentBatch().events).toEqual([
      {
        type: "element_activated",
        target: "product-card",
        itemId: "brownie-recheado",
        inputMethod: "pointer",
      },
    ]);
  });

  test("retries the identical batch after a transient failure", async () => {
    fetchMock
      .mockResolvedValueOnce(response(503))
      .mockResolvedValueOnce(response(204));
    startTelemetry();
    await flushTelemetry();
    const first = sentBatch();

    await flushTelemetry();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(31_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sentBatch(1)).toEqual(first);
  });

  test("coalesces hidden and pagehide into one final Beacon", () => {
    startTelemetry();
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("pagehide"));

    expect(beaconMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("falls back to keepalive fetch when Beacon is unavailable", async () => {
    beaconMock.mockReturnValue(false);
    startTelemetry();
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await Promise.resolve();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((fetchMock.mock.calls[0][1] as RequestInit).keepalive).toBe(true);
  });

  test("does not send while offline and preserves the batch for reconnect", async () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: false,
    });
    startTelemetry();
    await flushTelemetry();
    expect(fetchMock).not.toHaveBeenCalled();

    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
    await flushTelemetry();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("purges a revoked category from queued events before sending", async () => {
    startTelemetry();
    trackTelemetryEvent({ type: "scroll_depth_reached", depthPct: 50 });
    setTelemetryPreferences({ ...ALL, scroll: false });
    startTelemetry();
    await flushTelemetry();

    expect(sentBatch().events).toEqual([{ type: "session_started" }]);
  });
});
