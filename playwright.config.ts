import { defineConfig, devices } from "@playwright/test";

// Override with E2E_PORT when another local app already owns the default
// (5173 is the dev server; 5174 may also host a different project).
const port = Number(process.env.E2E_PORT ?? 5174);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  // CI runners are slower and heavily shared: parallel workers made dialog
  // tests race React re-renders. Serial there, parallel locally.
  workers: process.env.CI ? 1 : undefined,
  use: {
    baseURL,
    ...devices["Desktop Chrome"],
  },
  webServer: {
    // --bypass-lock: Vite 8 refuses a second dev process for this project
    // while your interactive dev server is running; the e2e one is ephemeral.
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`,
    url: baseURL,
    // Never reuse an existing server: it may belong to another app.
    reuseExistingServer: false,
    timeout: 60_000,
    // The menu-config probe is opt-in in the app (off in production until the
    // admin app ships). The overlay test needs it on; Vite's loadEnv picks
    // this up from process.env.
    env: { menu_config_enabled: "1" },
  },
});
