import {
  ANA_DOCES_CATALOG,
  buildMenuProducts,
  priceRange,
} from "src/data/productCatalog";
import {
  DEPRECATED_PRODUCTS,
  DEPRECATED_SUBOPTIONS,
} from "../../../.deprecated/deprecatedProducts";
import { ASSET_PATHS } from "src/config/assetPaths";

const products = buildMenuProducts(ANA_DOCES_CATALOG);
const find = (name: RegExp) => products.find((p) => name.test(p._name));

describe("live product catalog", () => {
  test("builds one Product per active entry", () => {
    expect(products).toHaveLength(ANA_DOCES_CATALOG.length);
    expect(products.length).toBeGreaterThanOrEqual(8);
  });

  test("positions the Cookie Recheado figure", () => {
    expect(find(/^Cookie Recheado$/i)?.imagePosition).toBe("-12px 0");
    expect(find(/^Cookie Recheado$/i)?.imgSrc).toBe(
      ASSET_PATHS.img.products.cookieRecheado
    );
  });

  test("derives card ranges from fully priced sub-items", () => {
    expect(find(/cookie recheado/i)?.price).toBe("14,00 – 15,00");
    expect(find(/tabuleiro de brownie/i)?.price).toBe("95,00 – 120,00");
    expect(find(/Bolos festivos/i)?.price).toBe("90,00 – 308,00");
    expect(priceRange(ANA_DOCES_CATALOG[0])).toBe("95,00 – 120,00");
  });

  test("sorts the brownie tray next to the other brownie items", () => {
    const names = products.map((p) => p._name);
    const tray = names.findIndex((name) => /tabuleiro de brownie/i.test(name));
    const brownie = names.findIndex((name) => /brownie recheado/i.test(name));
    expect(Math.abs(tray - brownie)).toBeLessThanOrEqual(2);
  });

  test("keeps footnotes and new/updated products", () => {
    expect(find(/brownie recheado/i)?.footnote).toBe(
      "Quantidade mínima de 6 unidades (fornada)",
    );
    expect(find(/brownie recheado/i)?.price).toBe("14,00");
    for (const [name, image, position] of [
      [
        "Mini Cookies (Frasco Personalizado)",
        ASSET_PATHS.img.products.miniCookieJar,
        "-0.25rem 0",
      ],
      [
        "Mini Cookies (Saquinho)",
        ASSET_PATHS.img.products.miniCookieBag,
        "-0.5rem 0",
      ],
      [
        "Mini Brownies (Frasco Personalizado)",
        ASSET_PATHS.img.products.miniBrownieJar,
        "-0.25rem 0",
      ],
      [
        "Mini Brownies (Saquinho)",
        ASSET_PATHS.img.products.miniBrownieBag,
        "-0.5rem 0",
      ],
    ] as const) {
      const mini = products.find((p) => p._name === name);
      expect(mini).toBeDefined();
      expect(mini?.price).toBe("25,00");
      expect(mini?.imgSrc).toBe(image);
      expect(mini?.imagePosition).toBe(position);
    }
    expect(find(/^mini cookies \(saquinho\)$/i)?.footnote).toBe(
      "Quantidade mínima 2 saquinhos",
    );
    expect(find(/^mini brownies \(saquinho\)$/i)?.footnote).toBe(
      "Quantidade mínima 2 saquinhos",
    );
    expect(find(/geleias artesanais/i)?._name).toBe(
      "Geleias artesanais (Frutas da época)",
    );
    expect(find(/geleias artesanais/i)?.price).toBe("35,00 – 45,00");
  });

  test("retired cake sub-options are absent from Bolo caseiro ou afetivo but recoverable", () => {
    const bolo = products.find((p) =>
      /^Bolos caseiros e afetivos$/i.test(p._name),
    );
    expect(bolo).toBeDefined();
    for (const option of ["Cenoura Fit", "Morango"])
      expect(bolo?.options.some((o) => o.opName === option)).toBe(false);
    for (const option of ["Cenoura Fit", "Morango"])
      expect(DEPRECATED_SUBOPTIONS.some((o) => o[0] === option)).toBe(true);
  });

  test("card max includes the Grande size modifier", () => {
    expect(find(/^Bolos caseiros e afetivos$/i)?.price).toBe("40,00 – 88,00");
  });

  test("keeps the PATCH-2 cakes as options inside Bolos caseiros e afetivos", () => {
    expect(find(/^Bolo de Nozes com cobertura/i)).toBeUndefined();
    expect(
      find(/^Bolo de Churros com Cobertura de Mousse de Doce de Leite$/i)
    ).toBeUndefined();

    const caseiro = products.find((p) =>
      /^Bolos caseiros e afetivos$/i.test(p._name),
    );
    const priceOf = (name: string) =>
      caseiro?.options
        .find((o) => o.opName === name)
        ?.price.replace(/\u00a0/g, " ");
    for (const [size, price] of [
      ["Pequeno", "R$ 40,00"],
      ["Médio", "R$ 55,00"],
      ["Grande", "R$ 70,00"],
    ] as const)
      expect(
        priceOf(
          `${size} — Bolo de Churros com Cobertura de Mousse de Doce de Leite`,
        ),
      ).toBe(price);
    for (const [size, price] of [
      ["Pequeno", "R$ 45,00"],
      ["Médio", "R$ 70,00"],
      ["Grande", "R$ 85,00"],
    ] as const)
      expect(
        priceOf(
          `${size} — Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)`,
        ),
      ).toBe(price);

    // Explicit size prices must not be uplifted by the generic Grande factor.
    expect(find(/^Bolos caseiros e afetivos$/i)?.price).toBe("40,00 – 88,00");
  });

  test("applies the requested cake price increases and size variants", () => {
    const caseiro = products.find((p) =>
      /^Bolos caseiros e afetivos$/i.test(p._name),
    );
    const priceOf = (name: string) =>
      caseiro?.options
        .find((o) => o.opName === name)
        ?.price.replace(/\u00a0/g, " ");
    expect(priceOf("Banana Fit")).toBe("R$ 45,00");
    expect(priceOf("Chocolate")).toBe("R$ 40,00");
    expect(priceOf("Chocolate Fit")).toBe("R$ 50,00");
    expect(priceOf("Coco")).toBe("R$ 45,00");
    expect(priceOf("Maçã Fit")).toBe("R$ 60,00");
    expect(priceOf("Red Velvet")).toBe("R$ 80,00");

    const festa = products.find((p) => /^Bolos festivos$/i.test(p._name));
    const festaPrice = (name: string) =>
      festa?.options
        .find((o) => o.opName === name)
        ?.price.replace(/\u00a0/g, " ");
    expect(festaPrice("Pequeno — Chocolate com Brigadeiro e Kit Kat®")).toBe(
      "R$ 150,00",
    );
    expect(
      festaPrice(
        "Médio — Chocolate com Doce de Leite, Kit Kat® e Kinder Bueno®",
      ),
    ).toBe("R$ 210,00");
    expect(
      festaPrice(
        "Grande — Red Velvet com Mousse de Chocolate Branco e Morango",
      ),
    ).toBe("R$ 140,00");
  });

  test("Ferrero Rocher is a flavor of the cake product, not a separate item", () => {
    const ferrero = products.find((p) => /ferrero rocher/i.test(p._name));
    expect(ferrero).toBeUndefined();
    const festa = products.find((p) => /^Bolos festivos$/i.test(p._name));
    for (const [size, price] of [
      ["Pequeno", "R$ 150,00"],
      ["Médio", "R$ 200,00"],
      ["Grande", "R$ 250,00"],
    ] as const) {
      const option = festa?.options.find(
        (o) => o.opName === `${size} — Bolo de Ferrero Rocher®`,
      );
      expect(option).toBeDefined();
      expect(option?.price.replace(/\u00a0/g, " ")).toBe(price);
    }
    expect(
      DEPRECATED_PRODUCTS.some((p) => p[0] === "Bolo de Ferrero Rocher®"),
    ).toBe(true);
  });

  test("retired Bolo de Festa sub-options are absent and recoverable", () => {
    const cake = products.find((p) => /^Bolos festivos$/i.test(p._name));
    expect(cake).toBeDefined();
    for (const option of [
      "Branco com Mousse de Chocolate Branco e Framboesa",
      "Brigadeiro Confeitado e Morango",
      "Chocolate com Mousse de Ninho®, Nutella® e Morango",
    ]) {
      expect(cake?.options.some((o) => o.opName === option)).toBe(false);
      expect(DEPRECATED_SUBOPTIONS.some((o) => o[0] === option)).toBe(true);
    }
  });

  test("retired products live in the deprecated record, not the live menu", () => {
    const liveNames = products.map((p) => p._name).join(" ");
    for (const name of [
      "Bolo de Pote",
      "Palha Gourmet",
      "Pavê de Pote",
      "Taça Recheada",
      "Torta Gelada",
      "Travessa Recheada",
      "Copo da Felicidade",
      "Mini Brownie Recheado",
      "Mini Cookie — saquinho",
      "Mini brownie (sem recheio)",
    ]) {
      expect(liveNames).not.toContain(name);
      expect(
        DEPRECATED_PRODUCTS.some(
          (p) => typeof p[0] === "string" && p[0].includes(name),
        ),
      ).toBe(true);
    }
  });
});
