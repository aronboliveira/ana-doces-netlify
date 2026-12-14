import { trackTelemetry } from "./client";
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
