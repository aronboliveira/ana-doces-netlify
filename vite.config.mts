import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // `maintenance_mode=0|1` lives in the root .env (documented in AGENTS.md).
  // loadEnv with an empty prefix reads it; `define` injects the literal into
  // client code so no VITE_ prefix or import.meta usage is needed (Jest-safe).
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    define: {
      "process.env.maintenance_mode": JSON.stringify(
        env.maintenance_mode === "1" ? "1" : "0"
      ),
      // Sender-app snapshot endpoint and fetch budget. Kept bare (like the
      // maintenance flag) so Jest needs no import.meta transform.
      "process.env.menu_config_url": JSON.stringify(
        env.menu_config_url?.trim() || "/api/menu-config"
      ),
      "process.env.menu_config_timeout_ms": JSON.stringify(
        env.menu_config_timeout_ms?.trim() || "3000"
      ),
    },
    resolve: {
      // tsconfig.json sets baseUrl to the project root, so imports like
      // "src/handlersCmn" resolve in TypeScript. Vite doesn't read baseUrl —
      // mirror it here (Jest does the same via modulePaths: ["<rootDir>"]).
      alias: {
        src: path.resolve(import.meta.dirname, "src"),
      },
    },
    build: {
      outDir: "dist",
    },
  };
});
