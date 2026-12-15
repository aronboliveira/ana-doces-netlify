/** @jest-environment node */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const readRepoFile = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("fallbacks sem JavaScript e rota inexistente", () => {
  test("o cardápio explica a exigência de JavaScript em pt-BR e oferece contato", () => {
    const html = readRepoFile("index.html");
    const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? "";

    expect(noscript).toContain("precisa de JavaScript");
    expect(noscript).not.toMatch(/\b(You need|enable|enable JavaScript to run)\b/);
    expect(noscript).toContain("https://wa.me/5521983022926");
    expect(noscript).toContain("https://www.instagram.com/anadoces_rj/");
  });

  test("a página 404 é estática, pt-BR e devolve ao cardápio", () => {
    const html = readRepoFile("public/404.html");

    expect(html).toContain('lang="pt-BR"');
    expect(html).toContain('name="robots" content="noindex"');
    expect(html).toContain('href="/"');
  });

  test("a rota de ingestão cai na 404 quando a Edge Function não é publicada", () => {
    const toml = readRepoFile("netlify.toml");
    const rule = toml.match(
      /\[\[redirects\]\]\s*from = "\/api\/telemetry"\s*to = "([^"]+)"\s*status = (\d+)/,
    );

    expect(rule?.[1]).toBe("/404.html");
    expect(rule?.[2]).toBe("404");
  });
});
