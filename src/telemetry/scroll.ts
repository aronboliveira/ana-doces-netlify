import {
  TELEMETRY_DEPTHS,
  type TelemetryDepth,
  type TelemetryEvent,
} from "./contract";

type Track = (event: TelemetryEvent) => void;

/** Emits only newly crossed milestones after consent. Milestones already
 * visible at initialization are treated as pre-consent history, not backfill. */
export function startScrollTracking(track: Track): () => void {
  let frame: number | ReturnType<typeof setTimeout> | undefined;
  let usingTimeout = false;
  const percentage = () => {
    const height = document.documentElement.scrollHeight;
    if (height <= 0) return 0;
    return Math.max(
      0,
      Math.min(100, ((window.scrollY + window.innerHeight) / height) * 100),
    );
  };
  let maximum = percentage();
  const reached = new Set<TelemetryDepth>(
    TELEMETRY_DEPTHS.filter(depth => depth <= maximum),
  );

  const measure = () => {
    frame = undefined;
    const current = percentage();
    if (current <= maximum) return;
    maximum = current;
    for (const depth of TELEMETRY_DEPTHS) {
      if (depth > maximum || reached.has(depth)) continue;
      reached.add(depth);
      track({ type: "scroll_depth_reached", depthPct: depth });
    }
  };
  const schedule = () => {
    if (frame !== undefined) return;
    if (typeof window.requestAnimationFrame === "function") {
      usingTimeout = false;
      frame = window.requestAnimationFrame(measure);
    } else {
      usingTimeout = true;
      frame = setTimeout(measure, 16);
    }
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });

  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    if (frame === undefined) return;
    if (usingTimeout) clearTimeout(frame);
    else window.cancelAnimationFrame(frame as number);
    frame = undefined;
  };
}
