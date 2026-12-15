import {
  TELEMETRY_ENDPOINT,
  TELEMETRY_LIMITS,
  telemetryUtcDay,
  type TelemetryBatch,
  type TelemetryEvent,
} from "./contract";
import {
  getTelemetryConsent,
  isTelemetryCategoryEnabled,
  TELEMETRY_SESSION_KEY,
} from "./consent";
import { telemetryEventCategory } from "./eventCategories";
import { startScrollTracking } from "./scroll";
import {
  isFreshTelemetryDay,
  isTelemetryUuid,
  parseTelemetryEvent,
  telemetryBatchBytes,
} from "./validation";

const FETCH_TIMEOUT_MS = 10_000;
const MAX_RETRY_DELAY_MS = 30_000;

type PendingBatch = {
  batch: TelemetryBatch;
  body: string;
  attempts: number;
  nextAttemptAt: number;
};
type ActiveRequest = {
  controller: AbortController;
  item: PendingBatch;
};

let queue: TelemetryEvent[] = [];
let pending: PendingBatch | undefined;
let active: ActiveRequest | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let stopScroll: (() => void) | undefined;
let sessionId: string | undefined;
let started = false;
let sessionTracked = false;
let finalTransitionHandled = false;
let epoch = 0;

function allowed(event: TelemetryEvent): boolean {
  return (
    getTelemetryConsent() === "granted" &&
    isTelemetryCategoryEnabled(telemetryEventCategory(event))
  );
}

function getSessionId(): string {
  if (sessionId) return sessionId;
  try {
    const stored = sessionStorage.getItem(TELEMETRY_SESSION_KEY);
    sessionId = isTelemetryUuid(stored) ? stored : crypto.randomUUID();
    sessionStorage.setItem(TELEMETRY_SESSION_KEY, sessionId);
  } catch {
    sessionId = crypto.randomUUID();
  }
  return sessionId;
}

function prepare(): void {
  if (pending || queue.length === 0) return;
  const events = queue.slice(0, TELEMETRY_LIMITS.maxEvents);
  const base = {
    schemaVersion: 1 as const,
    batchId: crypto.randomUUID(),
    sessionId: getSessionId(),
    day: telemetryUtcDay(),
  };
  let batch: TelemetryBatch = { ...base, events };
  // Never remove events from the real queue until a bounded batch is ready.
  while (events.length > 1 && telemetryBatchBytes(batch) > TELEMETRY_LIMITS.maxBytes) {
    events.pop();
    batch = { ...base, events };
  }
  if (telemetryBatchBytes(batch) > TELEMETRY_LIMITS.maxBytes) {
    // Approved events should always fit. Drop one pathological event rather
    // than blocking every later event or breaking the menu.
    queue.shift();
    return;
  }
  queue.splice(0, events.length);
  pending = {
    batch,
    body: JSON.stringify(batch),
    attempts: 0,
    nextAttemptAt: 0,
  };
}

/** Drops queued events whose category was revoked. An unsent pending batch is
 * re-created with a new ID if necessary; transmitted data cannot be recalled. */
function reconcilePreferences(): void {
  queue = queue.filter(allowed);
  if (!pending) return;
  const retained = pending.batch.events.filter(allowed);
  if (retained.length === pending.batch.events.length) return;
  epoch++;
  active?.controller.abort();
  active = undefined;
  pending = undefined;
  queue = [...retained, ...queue].slice(0, TELEMETRY_LIMITS.maxBuffered);
}

export function trackTelemetryEvent(event: TelemetryEvent): void {
  if (!started || !allowed(event) || queue.length >= TELEMETRY_LIMITS.maxBuffered)
    return;
  const valid = parseTelemetryEvent(event);
  if (valid) queue.push(valid);
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0)
    return Math.min(seconds * 1000, MAX_RETRY_DELAY_MS);
  const date = Date.parse(value);
  if (!Number.isFinite(date)) return undefined;
  return Math.min(Math.max(0, date - Date.now()), MAX_RETRY_DELAY_MS);
}

function scheduleRetry(item: PendingBatch, retryAfter?: number): void {
  if (pending !== item) return;
  if (item.attempts >= TELEMETRY_LIMITS.maxAttempts) {
    pending = undefined;
    return;
  }
  const backoff =
    retryAfter ?? Math.min(1000 * 2 ** (item.attempts - 1), MAX_RETRY_DELAY_MS);
  const jitter = retryAfter === undefined ? Math.floor(Math.random() * 250) : 0;
  item.nextAttemptAt = Date.now() + backoff + jitter;
}

function tryBeacon(body: string): boolean {
  if (typeof navigator.sendBeacon !== "function") return false;
  try {
    return navigator.sendBeacon(
      TELEMETRY_ENDPOINT,
      new Blob([body], { type: "text/plain;charset=UTF-8" }),
    );
  } catch {
    return false;
  }
}

/** Best-effort single-flight flush. Periodic requests use ordinary fetch;
 * lifecycle flushes prefer Beacon and use keepalive fetch as fallback. */
export async function flushTelemetry(final = false): Promise<void> {
  if (!started || getTelemetryConsent() !== "granted") return;
  try {
    reconcilePreferences();
    prepare();
    const item = pending;
    if (!item) return;
    if (!isFreshTelemetryDay(item.batch.day)) {
      pending = undefined;
      return;
    }

    if (final && tryBeacon(item.body)) {
      if (pending === item) pending = undefined;
      // The active request and Beacon share an immutable batch ID, so the
      // server can deduplicate them if both arrive.
      epoch++;
      active?.controller.abort();
      active = undefined;
      return;
    }
    if (final && active) {
      epoch++;
      active.controller.abort();
      active = undefined;
    }
    if (active) return;
    if (!final && navigator.onLine === false) return;
    if (!final && Date.now() < item.nextAttemptAt) return;
    if (item.attempts >= TELEMETRY_LIMITS.maxAttempts) {
      pending = undefined;
      return;
    }

    item.attempts++;
    const controller = new AbortController();
    active = { controller, item };
    const generation = epoch;
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(TELEMETRY_ENDPOINT, {
        method: "POST",
        body: item.body,
        keepalive: final,
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        credentials: "omit",
        signal: controller.signal,
      });
      if (generation !== epoch) return;
      if (
        response.status === 204 ||
        (response.status >= 400 &&
          response.status < 500 &&
          response.status !== 408 &&
          response.status !== 429)
      ) {
        if (pending === item) pending = undefined;
        return;
      }
      if (
        response.status === 408 ||
        response.status === 429 ||
        response.status >= 500
      )
        scheduleRetry(item, parseRetryAfter(response.headers.get("retry-after")));
    } catch {
      if (generation === epoch) scheduleRetry(item);
    } finally {
      clearTimeout(timeout);
      if (active?.controller === controller) active = undefined;
    }
  } catch {
    // Telemetry is deliberately isolated from the public menu.
  }
}

function flushFinalTransition(): void {
  if (finalTransitionHandled) return;
  finalTransitionHandled = true;
  void flushTelemetry(true);
}
function onVisibilityChange(): void {
  if (document.visibilityState === "hidden") flushFinalTransition();
  else finalTransitionHandled = false;
}
function onPageHide(): void {
  flushFinalTransition();
}
function onPageShow(): void {
  finalTransitionHandled = false;
}
function onOnline(): void {
  if (document.visibilityState === "visible") void flushTelemetry();
}

function attachLifecycle(): void {
  if (timer !== undefined) return;
  timer = setInterval(() => {
    if (document.visibilityState === "visible") void flushTelemetry();
  }, TELEMETRY_LIMITS.intervalMs);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("pageshow", onPageShow);
  window.addEventListener("online", onOnline);
}
function detachLifecycle(): void {
  if (timer !== undefined) clearInterval(timer);
  timer = undefined;
  document.removeEventListener("visibilitychange", onVisibilityChange);
  window.removeEventListener("pagehide", onPageHide);
  window.removeEventListener("pageshow", onPageShow);
  window.removeEventListener("online", onOnline);
}

function reconcileScrollTracking(): void {
  if (started && isTelemetryCategoryEnabled("scroll")) {
    if (!stopScroll) stopScroll = startScrollTracking(trackTelemetryEvent);
    return;
  }
  stopScroll?.();
  stopScroll = undefined;
}

/** Idempotent across React roots and category changes. The session-start event
 * is emitted only when visit counting is enabled and at most once per session. */
export function startTelemetry(): void {
  if (getTelemetryConsent() !== "granted") return;
  if (!started) {
    started = true;
    attachLifecycle();
  }
  reconcilePreferences();
  reconcileScrollTracking();
  if (isTelemetryCategoryEnabled("visits") && !sessionTracked) {
    sessionTracked = true;
    trackTelemetryEvent({ type: "session_started" });
  }
}

export function stopTelemetry(): void {
  epoch++;
  started = false;
  sessionTracked = false;
  sessionId = undefined;
  queue = [];
  pending = undefined;
  active?.controller.abort();
  active = undefined;
  finalTransitionHandled = false;
  stopScroll?.();
  stopScroll = undefined;
  detachLifecycle();
}
