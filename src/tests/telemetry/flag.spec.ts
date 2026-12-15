// Guards the compile-time telemetry gate itself: `vite.config.mts` only emits
// "1" for a production build on Netlify's production context, and the browser
// check additionally requires the canonical origin.
type TelemetryConfig = typeof import("src/config/telemetry");

const loadConfig = (): TelemetryConfig => {
  let mod: TelemetryConfig | undefined;
  jest.isolateModules(() => {
    mod = require("src/config/telemetry") as TelemetryConfig;
  });
  if (!mod) throw new Error("src/config/telemetry did not load");
  return mod;
};

describe("telemetry compile-time flag", () => {
  let previous: string | undefined;
  beforeEach(() => {
    previous = process.env.telemetry_enabled;
  });
  afterEach(() => {
    if (previous === undefined) delete process.env.telemetry_enabled;
    else process.env.telemetry_enabled = previous;
  });

  test("anything other than the exact string '1' stays disabled", () => {
    delete process.env.telemetry_enabled;
    expect(loadConfig().telemetryFlagEnabled).toBe(false);
    process.env.telemetry_enabled = "0";
    expect(loadConfig().telemetryFlagEnabled).toBe(false);
    process.env.telemetry_enabled = "true";
    expect(loadConfig().telemetryFlagEnabled).toBe(false);
  });

  test("flag 1 alone is not enough outside the canonical origin", () => {
    process.env.telemetry_enabled = "1";
    const config = loadConfig();
    expect(config.telemetryFlagEnabled).toBe(true);
    // jsdom runs on http://localhost, not the published menu origin.
    expect(config.telemetryBrowserEnabled).toBe(false);
  });
});
