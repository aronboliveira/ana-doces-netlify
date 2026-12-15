import { telemetryBrowserEnabled } from "../config/telemetry";

export type TelemetryConsent = "unknown" | "granted" | "denied";
export const TELEMETRY_CATEGORIES = [
  "visits",
  "interactions",
  "scroll",
  "modals",
] as const;
export type TelemetryCategory = (typeof TELEMETRY_CATEGORIES)[number];
export type TelemetryCategoryPreferences = Record<TelemetryCategory, boolean>;
export type TelemetryPreferenceSnapshot = Readonly<{
  status: TelemetryConsent;
  categories: Readonly<TelemetryCategoryPreferences>;
}>;

export const TELEMETRY_CONSENT_KEY = "ana.telemetry.consent.v1";
export const TELEMETRY_SESSION_KEY = "ana.telemetry.session.v1";

const ALL_ENABLED: TelemetryCategoryPreferences = {
  visits: true,
  interactions: true,
  scroll: true,
  modals: true,
};
const ALL_DISABLED: TelemetryCategoryPreferences = {
  visits: false,
  interactions: false,
  scroll: false,
  modals: false,
};
const SERVER_SNAPSHOT: TelemetryPreferenceSnapshot = Object.freeze({
  status: "unknown",
  categories: Object.freeze({ ...ALL_DISABLED }),
});
const listeners = new Set<() => void>();
let initialized = false;

function snapshot(
  status: TelemetryConsent,
  categories: TelemetryCategoryPreferences,
): TelemetryPreferenceSnapshot {
  return Object.freeze({
    status,
    categories: Object.freeze({ ...categories }),
  });
}
function fromCategories(
  categories: TelemetryCategoryPreferences,
): TelemetryPreferenceSnapshot {
  const enabled = TELEMETRY_CATEGORIES.some(category => categories[category]);
  return snapshot(enabled ? "granted" : "denied", categories);
}
function validCategories(input: unknown): TelemetryCategoryPreferences | null {
  if (typeof input !== "object" || input === null || Array.isArray(input))
    return null;
  const value = input as Record<string, unknown>;
  const categories = { ...ALL_DISABLED };
  for (const category of TELEMETRY_CATEGORIES) {
    if (typeof value[category] !== "boolean") return null;
    categories[category] = value[category] as boolean;
  }
  return categories;
}
function readStoredPreferences(): TelemetryPreferenceSnapshot {
  if (!telemetryBrowserEnabled) return SERVER_SNAPSHOT;
  try {
    const stored = localStorage.getItem(TELEMETRY_CONSENT_KEY);
    if (stored === null) return SERVER_SNAPSHOT;
    // Compatibility with the initial single-choice prototype.
    if (stored === "granted") return fromCategories(ALL_ENABLED);
    if (stored === "denied") return fromCategories(ALL_DISABLED);
    const parsed = JSON.parse(stored) as unknown;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      (parsed as Record<string, unknown>).version !== 1
    )
      return SERVER_SNAPSHOT;
    const categories = validCategories(
      (parsed as Record<string, unknown>).categories,
    );
    return categories ? fromCategories(categories) : SERVER_SNAPSHOT;
  } catch {
    return SERVER_SNAPSHOT;
  }
}

let preferences = readStoredPreferences();

function clearSessionId(): void {
  try {
    sessionStorage.removeItem(TELEMETRY_SESSION_KEY);
  } catch {
    // Storage may be unavailable in private/restricted browsing contexts.
  }
}
function samePreferences(next: TelemetryPreferenceSnapshot): boolean {
  return (
    next.status === preferences.status &&
    TELEMETRY_CATEGORIES.every(
      category => next.categories[category] === preferences.categories[category],
    )
  );
}
function applyPreferences(next: TelemetryPreferenceSnapshot): void {
  if (next.status !== "granted") clearSessionId();
  if (samePreferences(next)) return;
  preferences = next;
  listeners.forEach(listener => listener());
}
function persistPreferences(categories: TelemetryCategoryPreferences): void {
  try {
    localStorage.setItem(
      TELEMETRY_CONSENT_KEY,
      JSON.stringify({ version: 1, categories }),
    );
  } catch {
    // The in-memory choice still applies when persistent storage is blocked.
  }
}

/** Reconciles local state at bootstrap, after BFCache restores and after
 * cross-tab preference removal. A fresh grant never reuses a stale session. */
export function refreshTelemetryConsent(): void {
  applyPreferences(readStoredPreferences());
}
export function getTelemetryConsent(): TelemetryConsent {
  return preferences.status;
}
export function getTelemetryPreferences(): TelemetryPreferenceSnapshot {
  return preferences;
}
export const getTelemetryConsentServerSnapshot = (): TelemetryConsent =>
  "unknown";
export const getTelemetryPreferencesServerSnapshot =
  (): TelemetryPreferenceSnapshot => SERVER_SNAPSHOT;

export function subscribeTelemetryConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The two strip-level actions deliberately enable or disable every category. */
export function setTelemetryConsent(next: "granted" | "denied"): void {
  setTelemetryPreferences(next === "granted" ? ALL_ENABLED : ALL_DISABLED);
}

/** Granular consent is stored as the four actual category choices. The master
 * switch in the dialog is only a derived UX control and has no stored flag. */
export function setTelemetryPreferences(
  categories: TelemetryCategoryPreferences,
): void {
  if (!telemetryBrowserEnabled) return;
  persistPreferences(categories);
  applyPreferences(fromCategories(categories));
}

export function isTelemetryCategoryEnabled(
  category: TelemetryCategory,
): boolean {
  return (
    telemetryBrowserEnabled &&
    preferences.status === "granted" &&
    preferences.categories[category]
  );
}

function onStorage(event: StorageEvent): void {
  if (event.key !== null && event.key !== TELEMETRY_CONSENT_KEY) return;
  refreshTelemetryConsent();
}
function onPageShow(): void {
  refreshTelemetryConsent();
}

/** Idempotent and independent of React roots. It owns only privacy listeners;
 * the heavier collector is initialized separately after affirmative consent. */
export function initializeTelemetryConsent(): void {
  if (initialized || !telemetryBrowserEnabled) return;
  initialized = true;
  refreshTelemetryConsent();
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", onPageShow);
}

/** Disposal is used by isolated tests and Vite HMR, not by normal navigation. */
export function disposeTelemetryConsent(): void {
  if (!initialized) return;
  window.removeEventListener("storage", onStorage);
  window.removeEventListener("pageshow", onPageShow);
  initialized = false;
}
