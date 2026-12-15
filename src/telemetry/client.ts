import { telemetryBrowserEnabled } from "../config/telemetry";
import type { TelemetryEvent } from "./contract";
import {
  disposeTelemetryConsent,
  getTelemetryConsent,
  initializeTelemetryConsent,
  isTelemetryCategoryEnabled,
  subscribeTelemetryConsent,
} from "./consent";
import { telemetryEventCategory } from "./eventCategories";

type TelemetryService = typeof import("./service");
let servicePromise: Promise<TelemetryService> | undefined;
let service: TelemetryService | undefined;
let unsubscribe: (() => void) | undefined;
let initialized = false;

function reportLoadFailure(error: unknown): void {
  servicePromise = undefined;
  console.warn(
    `Telemetry collector could not be loaded: ${(error as Error).message}`,
  );
}

/** The only import of the collector in the application is dynamic. Before
 * consent this module holds no queue, session ID, timers or DOM listeners. */
function loadService(): Promise<TelemetryService> {
  if (!servicePromise) {
    servicePromise = import("./service")
      .then(module => {
        service = module;
        return module;
      })
      .catch(error => {
        servicePromise = undefined;
        throw error;
      });
  }
  return servicePromise;
}

function synchronizeService(): void {
  if (getTelemetryConsent() !== "granted") {
    service?.stopTelemetry();
    return;
  }
  void loadService()
    .then(module => {
      if (getTelemetryConsent() === "granted") module.startTelemetry();
    })
    .catch(reportLoadFailure);
}

/** Called once from the imperative application bootstrap, never by individual
 * React roots. Safe under HMR and repeated initialization. */
export function initializeTelemetry(): void {
  if (initialized || !telemetryBrowserEnabled) return;
  initialized = true;
  initializeTelemetryConsent();
  unsubscribe = subscribeTelemetryConsent(synchronizeService);
  synchronizeService();
}

/** Semantic instrumentation calls this facade. Events emitted while the async
 * chunk is loading are delivered in registration order if consent remains
 * valid; disabled categories do not even load the collector. */
export function trackTelemetry(event: TelemetryEvent): void {
  if (
    !telemetryBrowserEnabled ||
    getTelemetryConsent() !== "granted" ||
    !isTelemetryCategoryEnabled(telemetryEventCategory(event))
  )
    return;
  void loadService()
    .then(module => {
      if (
        getTelemetryConsent() === "granted" &&
        isTelemetryCategoryEnabled(telemetryEventCategory(event))
      )
        module.trackTelemetryEvent(event);
    })
    .catch(reportLoadFailure);
}

/** Requests an early flush after an outbound action, so a contact click is not
 * lost if the visitor leaves the menu before the next interval. */
export function flushTelemetryNow(): void {
  if (!telemetryBrowserEnabled || getTelemetryConsent() !== "granted") return;
  void loadService()
    .then(module => {
      if (getTelemetryConsent() === "granted") void module.flushTelemetry();
    })
    .catch(reportLoadFailure);
}

/** Used by isolated tests/HMR. Normal page navigation relies on the browser. */
export function disposeTelemetry(): void {
  unsubscribe?.();
  unsubscribe = undefined;
  service?.stopTelemetry();
  service = undefined;
  servicePromise = undefined;
  initialized = false;
  disposeTelemetryConsent();
}
