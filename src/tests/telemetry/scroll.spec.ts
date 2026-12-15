import { startScrollTracking } from "src/telemetry/scroll";
import type { TelemetryEvent } from "src/telemetry/contract";

describe("scroll telemetry", () => {
  test("emits only new milestones after initialization and stops cleanly", () => {
    const callbacks = new Map<number, FrameRequestCallback>();
    let nextFrame = 0;
    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      value: 2000,
    });
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 500,
    });
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      writable: true,
      value: 0,
    });
    Object.defineProperty(window, "requestAnimationFrame", {
      configurable: true,
      value: (callback: FrameRequestCallback) => {
        const id = ++nextFrame;
        callbacks.set(id, callback);
        return id;
      },
    });
    Object.defineProperty(window, "cancelAnimationFrame", {
      configurable: true,
      value: (id: number) => callbacks.delete(id),
    });
    const events: TelemetryEvent[] = [];
    const stop = startScrollTracking(event => events.push(event));
    const flushFrame = () => {
      const pending = [...callbacks.values()];
      callbacks.clear();
      pending.forEach(callback => callback(0));
    };

    // 25% was already visible before consent and must not be backfilled.
    expect(events).toEqual([]);
    window.scrollY = 500;
    window.dispatchEvent(new Event("scroll"));
    flushFrame();
    expect(events).toEqual([
      { type: "scroll_depth_reached", depthPct: 50 },
    ]);

    window.scrollY = 1500;
    window.dispatchEvent(new Event("scroll"));
    flushFrame();
    expect(events).toEqual([
      { type: "scroll_depth_reached", depthPct: 50 },
      { type: "scroll_depth_reached", depthPct: 75 },
      { type: "scroll_depth_reached", depthPct: 90 },
      { type: "scroll_depth_reached", depthPct: 100 },
    ]);

    window.scrollY = 0;
    window.dispatchEvent(new Event("scroll"));
    flushFrame();
    expect(events).toHaveLength(4);
    stop();
    window.scrollY = 1500;
    window.dispatchEvent(new Event("scroll"));
    expect(callbacks.size).toBe(0);
    expect(events).toHaveLength(4);
  });
});
