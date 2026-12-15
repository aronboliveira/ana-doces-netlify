/** @jest-environment node */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("telemetry function preparation", () => {
  test("includes functions when enabled and removes them when disabled", () => {
    const output = mkdtempSync(join(tmpdir(), "ana-telemetry-build-"));
    const run = (enabled: boolean) =>
      execFileSync(process.execPath, ["scripts/prepare-telemetry-functions.mjs"], {
        cwd: process.cwd(),
        env: {
          ...process.env,
          CONTEXT: "production",
          NETLIFY_DEV: "",
          telemetry_enabled: enabled ? "1" : "0",
          TELEMETRY_BUILD_ROOT: output,
        },
        encoding: "utf8",
      });

    try {
      expect(run(true)).toContain("Telemetry functions included");
      for (const [directory, file] of [
        ["telemetry-functions", "telemetry-report.ts"],
        ["telemetry-functions", "telemetry-retention.ts"],
        ["telemetry-edge-functions", "telemetry.ts"],
        ["lib", "telemetry-ingest.ts"],
      ])
        expect(existsSync(join(output, directory, file))).toBe(true);

      expect(run(false)).toContain("Telemetry functions omitted");
      for (const directory of [
        "telemetry-functions",
        "telemetry-edge-functions",
        "lib",
      ])
        expect(readdirSync(join(output, directory))).toEqual([]);
    } finally {
      rmSync(output, { recursive: true, force: true });
    }
  });
});
