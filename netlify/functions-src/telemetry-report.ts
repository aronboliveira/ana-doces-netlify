import { timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { TELEMETRY_STORE } from "../../src/telemetry/contract.ts";
import {
  buildTelemetryReport,
  isTelemetryReportDayAllowed,
} from "../lib/telemetry-report.ts";

const headers = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

function authorized(req: Request): boolean {
  const token = process.env.TELEMETRY_REPORT_TOKEN;
  if (!token || token.length < 32) return false;
  const expected = Buffer.from(`Bearer ${token}`);
  const actual = Buffer.from(req.headers.get("authorization") ?? "");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export default async function report(req: Request): Promise<Response> {
  // telemetry_enabled must be scoped to production in Netlify. CONTEXT is a
  // build-time guarantee, not a portable Functions runtime guarantee.
  if (process.env.telemetry_enabled !== "1")
    return json({ error: "indisponivel" }, 404);
  if (!authorized(req)) return json({ error: "nao_autorizado" }, 401);
  if (req.method !== "GET") return json({ error: "metodo_nao_permitido" }, 405);

  const day = new URL(req.url).searchParams.get("day") ?? "";
  if (!isTelemetryReportDayAllowed(day)) return json({ error: "data_invalida" }, 400);
  try {
    const store = getStore({ name: TELEMETRY_STORE, consistency: "strong" });
    const report = await buildTelemetryReport(store, day);
    return json(report);
  } catch (error) {
    const reason = (error as Error).message;
    if (reason === "report_budget_exceeded")
      return json({ error: "limite_do_relatorio_excedido" }, 503);
    if (reason === "incomplete_report")
      return json({ error: "relatorio_incompleto" }, 503);
    return json({ error: "relatorio_indisponivel" }, 503);
  }
}
