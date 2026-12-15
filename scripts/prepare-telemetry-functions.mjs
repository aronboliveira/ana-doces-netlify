import { cpSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

// Netlify's function directories are generated, never edited directly. A
// production build with telemetry disabled contains no invocable telemetry
// endpoints; the explicit /api/telemetry redirect then returns 404.
const enabled =
  process.env.telemetry_enabled === "1" &&
  (process.env.CONTEXT === "production" || process.env.NETLIFY_DEV === "true");
const outputRoot = resolve(
  process.cwd(),
  process.env.TELEMETRY_BUILD_ROOT ?? ".netlify",
);
const mappings = [
  ["netlify/functions-src", "telemetry-functions"],
  ["netlify/edge-functions-src", "telemetry-edge-functions"],
  ["netlify/lib", "lib"],
];

for (const [source, directory] of mappings) {
  const destination = resolve(outputRoot, directory);
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });
  if (enabled) cpSync(resolve(process.cwd(), source), destination, { recursive: true });
}

console.info(
  `Telemetry functions ${enabled ? "included" : "omitted"} (CONTEXT=${process.env.CONTEXT ?? "unset"}, NETLIFY_DEV=${process.env.NETLIFY_DEV ?? "unset"}).`,
);
