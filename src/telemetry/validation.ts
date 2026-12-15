import {
  TELEMETRY_DEPTHS,
  TELEMETRY_INPUTS,
  TELEMETRY_LIMITS,
  TELEMETRY_MODALS,
  TELEMETRY_PRODUCT_ID_SET,
  TELEMETRY_TARGETS,
  parseTelemetryUtcDay,
  type TelemetryBatch,
  type TelemetryEvent,
  type TelemetryInput,
  type TelemetryModal,
  type TelemetryTarget,
} from "./contract.ts";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const DAY_MS = 86_400_000;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
export const isTelemetryUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID_V4.test(value);
const isProductId = (value: unknown): value is string =>
  typeof value === "string" && TELEMETRY_PRODUCT_ID_SET.has(value);

export function parseTelemetryEvent(input: unknown): TelemetryEvent | null {
  if (!isObject(input) || typeof input.type !== "string") return null;
  if (input.type === "session_started") return { type: "session_started" };

  if (input.type === "scroll_depth_reached") {
    const depthPct = Number(input.depthPct);
    if (!TELEMETRY_DEPTHS.includes(depthPct as (typeof TELEMETRY_DEPTHS)[number]))
      return null;
    return {
      type: "scroll_depth_reached",
      depthPct: depthPct as (typeof TELEMETRY_DEPTHS)[number],
    };
  }

  if (input.type === "element_activated") {
    if (
      typeof input.target !== "string" ||
      !TELEMETRY_TARGETS.includes(input.target as TelemetryTarget) ||
      typeof input.inputMethod !== "string" ||
      !TELEMETRY_INPUTS.includes(input.inputMethod as TelemetryInput)
    )
      return null;
    if (input.target === "product-card" && !isProductId(input.itemId))
      return null;
    if (input.target !== "product-card" && input.itemId !== undefined)
      return null;
    return {
      type: "element_activated",
      target: input.target as TelemetryTarget,
      ...(input.itemId === undefined ? {} : { itemId: input.itemId as string }),
      inputMethod: input.inputMethod as TelemetryInput,
    };
  }

  if (input.type === "modal_opened" || input.type === "modal_closed") {
    if (
      typeof input.modalId !== "string" ||
      !TELEMETRY_MODALS.includes(input.modalId as TelemetryModal)
    )
      return null;
    if (input.modalId === "product-options" && !isProductId(input.itemId))
      return null;
    if (input.modalId !== "product-options" && input.itemId !== undefined)
      return null;
    const shared = {
      modalId: input.modalId as TelemetryModal,
      ...(input.itemId === undefined ? {} : { itemId: input.itemId as string }),
    };
    if (input.type === "modal_opened")
      return { type: "modal_opened", ...shared };
    if (
      typeof input.durationMs !== "number" ||
      !Number.isInteger(input.durationMs) ||
      input.durationMs < 0 ||
      input.durationMs > TELEMETRY_LIMITS.maxDurationMs
    )
      return null;
    return {
      type: "modal_closed",
      ...shared,
      durationMs: input.durationMs,
    };
  }

  return null;
}

/** Decodes historical or incoming batches without applying a freshness rule.
 * Only approved fields are reconstructed; the input object is never retained. */
export function parseTelemetryBatch(input: unknown): TelemetryBatch | null {
  if (
    !isObject(input) ||
    input.schemaVersion !== 1 ||
    !isTelemetryUuid(input.batchId) ||
    !isTelemetryUuid(input.sessionId) ||
    typeof input.day !== "string" ||
    !Number.isFinite(parseTelemetryUtcDay(input.day)) ||
    !Array.isArray(input.events) ||
    input.events.length === 0 ||
    input.events.length > TELEMETRY_LIMITS.maxEvents
  )
    return null;
  const events: TelemetryEvent[] = [];
  for (const candidate of input.events as unknown[]) {
    const event = parseTelemetryEvent(candidate);
    if (!event) return null;
    events.push(event);
  }
  return {
    schemaVersion: 1,
    batchId: input.batchId,
    sessionId: input.sessionId,
    day: input.day,
    events,
  };
}

/** Ingestion accepts today and yesterday only, allowing bounded retries while
 * rejecting old or future-dated data. */
export function isFreshTelemetryDay(day: string, now = Date.now()): boolean {
  const dayMs = parseTelemetryUtcDay(day);
  const today = Math.floor(now / DAY_MS) * DAY_MS;
  return (
    Number.isFinite(dayMs) && dayMs <= today && dayMs >= today - DAY_MS
  );
}

export function telemetryBatchBytes(batch: TelemetryBatch): number {
  return new TextEncoder().encode(JSON.stringify(batch)).byteLength;
}
