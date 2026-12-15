import { flushTelemetryNow, trackTelemetry } from "./client";
import {
  telemetryProductId,
  type TelemetryInput,
  type TelemetryTarget,
} from "./contract";

/** Shared semantic-action helpers. They never receive URLs, DOM text, search
 * terms or order contents. */
export function trackElementActivation(
  target: TelemetryTarget,
  detail: number,
): void {
  trackTelemetry({
    type: "element_activated",
    target,
    inputMethod: detail === 0 ? "keyboard" : "pointer",
  });
}

/** Contact links open another tab or hand the visitor to an external app, so
 * the click is flushed at once instead of waiting for the next interval — a
 * closed tab must not lose the only signal that the button was used. */
export function trackOutboundActivation(
  target: TelemetryTarget,
  detail: number,
): void {
  trackElementActivation(target, detail);
  flushTelemetryNow();
}

export function trackProductActivation(
  productName: string,
  inputMethod: TelemetryInput,
): void {
  trackTelemetry({
    type: "element_activated",
    target: "product-card",
    itemId: telemetryProductId(productName),
    inputMethod,
  });
}
