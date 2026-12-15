/** Pure telemetry contract shared by the browser, Edge ingestion and reports.
 * Keep this module free of React, DOM, Node and Netlify imports. */

export const TELEMETRY_ORIGIN = "https://anadoces-menu.netlify.app";
export const TELEMETRY_ENDPOINT = "/api/telemetry";
export const TELEMETRY_STORE = "ana-doces-telemetry-v1";

export const TELEMETRY_LIMITS = Object.freeze({
  intervalMs: 30_000,
  maxEvents: 20,
  maxBuffered: 100,
  maxBytes: 8_192,
  maxAttempts: 3,
  maxDurationMs: 7 * 24 * 60 * 60 * 1000,
  retentionDays: 30,
});

export const TELEMETRY_DEPTHS = [25, 50, 75, 90, 100] as const;
export const TELEMETRY_TARGETS = [
  "product-card",
  "search",
  "whatsapp",
  "instagram",
  "authors",
  "copy-order",
] as const;
export const TELEMETRY_MODALS = [
  "product-options",
  "infos",
  "maintenance",
] as const;
export const TELEMETRY_INPUTS = [
  "pointer",
  "keyboard",
  "swipe",
  "other",
] as const;

export type TelemetryDepth = (typeof TELEMETRY_DEPTHS)[number];
export type TelemetryTarget = (typeof TELEMETRY_TARGETS)[number];
export type TelemetryModal = (typeof TELEMETRY_MODALS)[number];
export type TelemetryInput = (typeof TELEMETRY_INPUTS)[number];

export type TelemetryEvent =
  | Readonly<{ type: "session_started" }>
  | Readonly<{
      type: "element_activated";
      target: TelemetryTarget;
      itemId?: string;
      inputMethod: TelemetryInput;
    }>
  | Readonly<{ type: "scroll_depth_reached"; depthPct: TelemetryDepth }>
  | Readonly<{
      type: "modal_opened";
      modalId: TelemetryModal;
      itemId?: string;
    }>
  | Readonly<{
      type: "modal_closed";
      modalId: TelemetryModal;
      itemId?: string;
      durationMs: number;
    }>;

export type TelemetryBatch = Readonly<{
  schemaVersion: 1;
  batchId: string;
  sessionId: string;
  day: string;
  events: readonly TelemetryEvent[];
}>;

/** Stable, non-sensitive catalog identifier. It intentionally does not use the
 * numeric card index, which can change when the menu is reordered. */
export function telemetryProductId(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("®", "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

/** Approved values are kept independent of the large catalog/DOM dependency
 * graph so the Edge bundle stays small. A unit test keeps them synchronized. */
export const TELEMETRY_PRODUCT_IDS = Object.freeze([
  "tabuleiro-de-brownie-gourmet",
  "brownie-recheado",
  "cookie-recheado",
  "cookie-sem-recheio",
  "geleias-artesanais-frutas-da-epoca",
  "bolos-caseiros-e-afetivos",
  "bolos-festivos",
  "mini-cookies-frasco-personalizado",
  "mini-cookies-saquinho",
  "mini-brownies-frasco-personalizado",
  "mini-brownies-saquinho",
] as const);

export const TELEMETRY_PRODUCT_ID_SET: ReadonlySet<string> = new Set(
  TELEMETRY_PRODUCT_IDS,
);

export const telemetryBatchPrefix = (day: string): string =>
  `v1/batches/${day}/`;
export const telemetryBatchKey = (day: string, id: string): string =>
  `${telemetryBatchPrefix(day)}${id}.json`;
export const telemetryUtcDay = (now = Date.now()): string =>
  new Date(now).toISOString().slice(0, 10);

export function parseTelemetryUtcDay(day: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return NaN;
  const ms = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(ms) && telemetryUtcDay(ms) === day ? ms : NaN;
}
