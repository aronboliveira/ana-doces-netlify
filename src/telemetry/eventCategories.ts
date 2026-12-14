import type { TelemetryEvent } from "./contract";
import type { TelemetryCategory } from "./consent";

/** Single mapping used by the lightweight facade and by queue reconciliation
 * when a visitor revokes only one category. */
export function telemetryEventCategory(
  event: TelemetryEvent,
): TelemetryCategory {
  switch (event.type) {
    case "session_started":
      return "visits";
    case "element_activated":
      return "interactions";
    case "scroll_depth_reached":
      return "scroll";
    case "modal_opened":
    case "modal_closed":
      return "modals";
  }
}
