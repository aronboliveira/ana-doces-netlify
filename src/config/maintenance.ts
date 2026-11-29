/** System feature flag, configured in the root `.env` as `maintenance_mode=0|1`.
 * Vite injects the value at dev/build time; Jest reads it from process.env.
 * 0 (default) = live menu; 1 = maintenance modal, backdrop and header bar. */
export const maintenanceModeEnabled = process.env.maintenance_mode === "1";
