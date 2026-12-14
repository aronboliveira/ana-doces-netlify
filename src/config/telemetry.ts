/** Compile-time telemetry gate, configured as `telemetry_enabled=0|1`.
 * Vite only emits "1" for a deliberate production build on Netlify's
 * production context; local development, previews, Jest and Playwright stay
 * disabled. The canonical-origin check is a second browser-side guard. */
import { TELEMETRY_ORIGIN } from "../telemetry/contract";

export const telemetryFlagEnabled = process.env.telemetry_enabled === "1";
export const telemetryBrowserEnabled =
  telemetryFlagEnabled &&
  typeof window !== "undefined" &&
  window.location.origin === TELEMETRY_ORIGIN;
