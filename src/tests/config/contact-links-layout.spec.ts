/** @jest-environment node */
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const readRepoFile = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory())
      return entry.name === "tests" ? [] : sourceFiles(path);
    return /\.(tsx?|html)$/.test(entry.name) ? [path] : [];
  });
}

describe("contador de contato e links oficiais", () => {
  test("nenhum arquivo do app aponta para o encurtador whatsa.me", () => {
    const offenders = sourceFiles(resolve(process.cwd(), "src")).filter(file =>
      readFileSync(file, "utf8").includes("https://whatsa.me"),
    );

    expect(offenders).toEqual([]);
  });

  test("todo ponto de entrada do WhatsApp abre uma conversa oficial", () => {
    for (const file of sourceFiles(resolve(process.cwd(), "src"))) {
      if (!/\.tsx$/.test(file)) continue;
      const content = readFileSync(file, "utf8");
      for (const match of content.matchAll(/https:\/\/wa\.me\/[^"'`\s]+/g))
        expect(match[0]).toContain("?text=");
    }

    for (const path of ["index.html", "public/404.html"]) {
      const html = readRepoFile(path);
      expect(html).toContain("wa.me/5521983022926?text=");
    }
  });

  test("os links de contato contam o toque e pedem envio imediato", () => {    for (const path of [
      "src/callers/DirectCaller.tsx",
      "src/modals/InfosModal.tsx",
      "src/modals/MaintenanceModal.tsx",
      "src/icons/InstIcon.tsx",
      "src/routing/Home.tsx",
      "src/interactives/Header.tsx",
    ]) {
      const content = readRepoFile(path);
      if (!content.includes('"whatsapp"') && !content.includes('"instagram"'))
        continue;
      expect(content).toContain("trackOutboundActivation(");
    }
  });

  test("o modelo da mensagem de pedido não usa emoji", () => {
    const template =
      readRepoFile("src/callers/DirectCaller.tsx").match(/`_Olá, Ana_![^`]+`/g) ??
      [];

    expect(template).not.toEqual([]);
    for (const literal of template)
      expect(literal).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  test("os atalhos estáticos de WhatsApp também evitam emoji", () => {
    for (const path of ["index.html", "public/404.html"]) {
      const href = readRepoFile(path).match(/https:\/\/wa\.me\/[^"\s]+/)?.[0] ?? "";
      expect(href).not.toEqual("");
      expect(decodeURIComponent(href)).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});
