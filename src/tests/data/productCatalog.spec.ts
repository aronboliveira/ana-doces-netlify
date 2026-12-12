import {
  ANA_DOCES_CATALOG,
  buildMenuProducts,
  priceRange,
} from "src/data/productCatalog";
import { ASSET_PATHS } from "src/config/assetPaths";
import { parseMenuConfig } from "src/config/menuConfig";
import { priceFor } from "src/data/priceTable";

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
    expect(find(/Bolos festivos/i)?.price).toBe("100,00 – 260,00");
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
    for (const [name, price, image, position] of [
      [
        "Mini Cookies (Frasco Personalizado)",
        "39,90",
        ASSET_PATHS.img.products.miniCookieJar,
        "-0.25rem 0",
      ],
      [
        "Mini Cookies (Saquinho)",
        "25,00",
        ASSET_PATHS.img.products.miniCookieBag,
        "-0.5rem 0",
      ],
      [
        "Mini Brownies (Frasco Personalizado)",
        "42,00",
        ASSET_PATHS.img.products.miniBrownieJar,
        "-0.25rem 0",
      ],
      [
        "Mini Brownies (Saquinho)",
        "28,00",
        ASSET_PATHS.img.products.miniBrownieBag,
        "-0.5rem 0",
      ],
    ] as const) {
      const mini = products.find((p) => p._name === name);
      expect(mini).toBeDefined();
      expect(mini?.price).toBe(price);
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
    expect(find(/geleias artesanais/i)?.price).toBe("35,00 – 40,00");
  });

  test("retired cake sub-options are absent from Bolos caseiros e afetivos", () => {
    const bolo = products.find((p) =>
      /^Bolos caseiros e afetivos$/i.test(p._name),
    );
    expect(bolo).toBeDefined();
    for (const option of ["Cenoura Fit", "Limão Fit", "Morango"])
      expect(bolo?.options.some((o) => o.opName === option)).toBe(false);
  });

  test("card max includes the Grande size modifier", () => {
    expect(find(/^Bolos caseiros e afetivos$/i)?.price).toBe("35,00 – 85,00");
  });

  test("keeps the PATCH-2 cakes as options inside Bolos caseiros e afetivos", () => {
    expect(find(/^Bolo de Nozes com cobertura/i)).toBeUndefined();
    expect(
      find(/^Bolo de Churros com Cobertura de Mousse de Doce de Leite$/i)
    ).toBeUndefined();

    const caseiro = products.find((p) =>
      /^Bolos caseiros e afetivos$/i.test(p._name),
    );
    const churros = "Bolo de Churros com Cobertura de Mousse de Doce de Leite";
    const nozes =
      "Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)";
    const priceOf = (name: string, size: string) =>
      caseiro?.options
        .find((o) => o.opName === name && o.size === size)
        ?.price.replace(/\u00a0/g, " ");
    expect(caseiro?.options.some((o) => /^(pequeno|médio|grande) —/i.test(o.opName))).toBe(false);
    for (const [size, price] of [
      ["pequeno", "R$ 40,00"],
      ["médio", "R$ 55,00"],
      ["grande", "R$ 70,00"],
    ] as const)
      expect(priceOf(churros, size)).toBe(price);
    for (const [size, price] of [
      ["pequeno", "R$ 45,00"],
      ["médio", "R$ 70,00"],
      ["grande", "R$ 85,00"],
    ] as const)
      expect(priceOf(nozes, size)).toBe(price);

    // Explicit size prices must not be uplifted by the generic Grande factor.
    expect(find(/^Bolos caseiros e afetivos$/i)?.price).toBe("35,00 – 85,00");
  });

  test("applies the PATCH-4 descriptions and mini cookie option list", () => {
    const caseiro = products.find((p) =>
      /^Bolos caseiros e afetivos$/i.test(p._name),
    );
    for (const option of caseiro?.options ?? []) {
      if (/Bolo de Churros com Cobertura/i.test(option.opName))
        expect(option.desc).toBe(
          "Delicioso bolo de massa leve, macia, acanelada e cremosidade no ponto certo!",
        );
      if (/Bolo de Nozes com cobertura/i.test(option.opName))
        expect(option.desc).toMatch(/^Equilíbrio sofisticado entre crocância/);
      expect(option.desc).not.toMatch(/bolo de (churros|nozes) (pequeno|médio|grande)/i);
    }

    for (const pattern of [
      /^Mini Cookies \(Frasco Personalizado\)$/i,
      /^Mini Cookies \(Saquinho\)$/i,
    ]) {
      const mini = find(pattern);
      expect(mini?.options.map((o) => o.opName)).toEqual([
        "Baunilha com Gotas de Chocolate",
        "Chocolatudo",
      ]);
    }
    expect(
      find(/^Mini Cookies \(Frasco Personalizado\)$/i)?.options.some((o) =>
        /Red Velvet/i.test(o.opName),
      ),
    ).toBe(false);
  });

  test("adds the PATCH-5.1 cookies and festivo size metadata", () => {
    const plain = find(/^Cookie sem recheio$/i);
    expect(plain?.price).toBe("12,00");
    expect(plain?.imgSrc).toBe(ASSET_PATHS.img.products.cookieSemRecheio);
    expect(plain?.imagePosition).toBe("-12px 0");
    expect(plain?.options.map((o) => o.opName)).toEqual(["Brown Butter"]);

    const recheado = find(/^Cookie Recheado$/i);
    for (const name of ["Dubai", "Limão Siciliano", "Churros"])
      expect(
        recheado?.options.find((o) => o.opName === name)?.price.replace(/\u00a0/g, " "),
      ).toBe("R$ 14,00");

    const festa = find(/^Bolos festivos$/i);
    const velvet = festa?.options.find(
      (o) =>
        o.opName === "Red Velvet com Mousse de Chocolate Branco e Morango" &&
        o.size === "pequeno",
    );
    expect(velvet).toBeDefined();
    expect(festa?.options.some((o) => /Cream Cheese/i.test(o.opName))).toBe(false);
    expect(
      festa?.options.some((o) => /^(pequeno|médio|grande) —/i.test(o.opName)),
    ).toBe(false);
  });

  test("applies the requested cake price increases and size variants", () => {
    const caseiro = products.find((p) =>
      /^Bolos caseiros e afetivos$/i.test(p._name),
    );
    const priceOf = (name: string) =>
      caseiro?.options
        .find((o) => o.opName === name)
        ?.price.replace(/\u00a0/g, " ");
    for (const [flavor, price] of [
      ["Banana", "R$ 35,00"],
      ["Banana Fit", "R$ 45,00"],
      ["Café", "R$ 50,00"],
      ["Cenoura", "R$ 45,00"],
      ["Chocolate", "R$ 45,00"],
      ["Chocolate Fit", "R$ 50,00"],
      ["Coco", "R$ 45,00"],
      ["Formigueiro", "R$ 40,00"],
      ["Laranja", "R$ 40,00"],
      ["Limão", "R$ 40,00"],
      ["Maçã Fit", "R$ 50,00"],
      ["Red Velvet", "R$ 60,00"],
    ] as const)
      expect(priceOf(flavor)).toBe(price);
    expect(priceOf("Limão Fit")).toBeUndefined();

    const festa = products.find((p) => /^Bolos festivos$/i.test(p._name));
    const festaPrice = (name: string, size?: string) =>
      festa?.options
        .find((o) => o.opName === name && (size === undefined || o.size === size))
        ?.price.replace(/\u00a0/g, " ");
    expect(
      festaPrice("Chocolate com Brigadeiro e Kit Kat®", "pequeno"),
    ).toBe("R$ 150,00");
    expect(
      festaPrice(
        "Chocolate com Doce de Leite, Kit Kat® e Kinder Bueno®",
        "médio",
      ),
    ).toBe("R$ 210,00");
    expect(
      festaPrice(
        "Red Velvet com Mousse de Chocolate Branco e Morango",
        "grande",
      ),
    ).toBe("R$ 140,00");
  });

  test("applies the PATCH-3 cake coverage descriptions", () => {
    const caseiro = products.find((p) =>
      /^Bolos caseiros e afetivos$/i.test(p._name),
    );
    const descOf = (name: string) =>
      caseiro?.options.find((o) => o.opName === name)?.desc;
    expect(descOf("Cenoura")).toMatch(
      /cobertura de ganache de chocolate/i,
    );
    expect(descOf("Chocolate")).toMatch(
      /cobertura de Ganache de chocolate/i,
    );
    expect(descOf("Coco")).toMatch(/cobertura feita com flocos de coco/i);
    expect(descOf("Formigueiro")).toMatch(
      /cobertura de Ganache de chocolate e granulado/i,
    );
    // Flavors without a PATCH-3 note keep their original description.
    expect(descOf("Banana")).not.toMatch(/cobertura/i);
  });

  test("Ferrero Rocher is a flavor of the cake product, not a separate item", () => {
    const ferrero = products.find((p) => /ferrero rocher/i.test(p._name));
    expect(ferrero).toBeUndefined();
    const festa = products.find((p) => /^Bolos festivos$/i.test(p._name));
    for (const [size, price] of [
      ["pequeno", "R$ 150,00"],
      ["médio", "R$ 200,00"],
      ["grande", "R$ 250,00"],
    ] as const) {
      const option = festa?.options.find(
        (o) => o.opName === "Ferrero Rocher®" && o.size === size,
      );
      expect(option).toBeDefined();
      expect(option?.price.replace(/\u00a0/g, " ")).toBe(price);
    }
  });

  test("retired Bolo de Festa sub-options are absent", () => {
    const cake = products.find((p) => /^Bolos festivos$/i.test(p._name));
    expect(cake).toBeDefined();
    for (const option of [
      "Branco com Mousse de Chocolate Branco e Framboesa",
      "Brigadeiro Confeitado e Morango",
      "Chocolate com Mousse de Ninho®, Nutella® e Morango",
    ]) {
      expect(cake?.options.some((o) => o.opName === option)).toBe(false);
    }
  });

  test("retired products stay out of the live menu", () => {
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
    }
  });
});

describe("admin config overlay", () => {
  const config = parseMenuConfig({
    version: 1,
    products: {
      "Cookie Recheado": {
        unavailable: true,
        unavailableText: "Sob encomenda",
        imageOverride: "brownie_generic.webp",
      },
      "Geleias artesanais (Frutas da época)": {
        priceOverrides: {
          "Frutas Vermelhas": "50,00",
          Pêssego: { pequeno: "46,00", médio: "48,00", grande: "52,00" },
        },
      },
      "Bolos caseiros e afetivos": {
        priceOverrides: {
          "Bolo de Churros com Cobertura de Mousse de Doce de Leite": {
            grande: "80,00",
          },
          Banana: { grande: "60,00" },
          "Red Velvet": { grande: "95,00" },
        },
      },
      "Mini Brownies (Frasco Personalizado)": { price: "30,00" },
    },
  })!;
  const overridden = buildMenuProducts(ANA_DOCES_CATALOG, config);
  const pick = (name: RegExp) =>
    overridden.find(product => name.test(product._name));

  test("masks a product and keeps its custom text", () => {
    const cookie = pick(/^Cookie Recheado$/i);
    expect(cookie?.unavailable).toBe(true);
    expect(cookie?.unavailableText).toBe("Sob encomenda");
    // Products without an override stay available.
    expect(pick(/^Brownie Recheado$/i)?.unavailable).toBe(false);
  });

  test("swaps the image through the /img/ root", () => {
    expect(pick(/^Cookie Recheado$/i)?.imgSrc).toBe(
      ASSET_PATHS.img.products.brownieRecheado
    );
  });

  test("sets a flat price for products without options", () => {
    expect(pick(/^Mini Brownies \(Frasco Personalizado\)$/i)?.price).toBe(
      "30,00"
    );
  });

  test("applies option overrides to both dialog rows and the card range", () => {
    const geleias = pick(/^geleias artesanais/i);
    const option = (name: string) =>
      geleias?.options.find(o => o.opName === name)?.price.replace(
        /\u00a0/g,
        " "
      );
    expect(option("Frutas Vermelhas")).toBe("R$ 50,00");
    expect(option("Pêssego")).toBe("R$ 46,00");
    // Maracujá keeps its bundled 40 and Pêssego's Grande reaches 52.
    expect(geleias?.price).toBe("35,00 – 52,00");
  });

  test("overrides explicit size rows and generic size records", () => {
    const caseiro = pick(/^bolos caseiros e afetivos$/i);
    const priceOf = (name: string, size?: string) =>
      caseiro?.options
        .find(o => o.opName === name && (size === undefined || o.size === size))
        ?.price.replace(/\u00a0/g, " ");
    expect(
      priceOf(
        "Bolo de Churros com Cobertura de Mousse de Doce de Leite",
        "grande"
      )
    ).toBe("R$ 80,00");
    // Fixed option: the initial row shows its Pequeno price, and the card
    // picks up the absolute Grande override.
    expect(priceOf("Red Velvet")).toBe("R$ 60,00");
    // A partial size record only replaces the supplied size; the card still
    // counts the bundled Pequeno/Médio values.
    expect(priceOf("Banana")).toBe("R$ 35,00");
    expect(caseiro?.price).toBe("35,00 – 95,00");
  });

  test("never mutates the bundled catalog or the frozen price table", () => {
    expect(priceFor("Geleias artesanais (Frutas da época)", "Frutas Vermelhas"))
      .toBe("40,00");
    expect(find(/^Cookie Recheado$/i)?.imgSrc).toBe(
      ASSET_PATHS.img.products.cookieRecheado
    );
    expect(
      priceRange(
        ANA_DOCES_CATALOG.find(seed => /^Bolos caseiros/i.test(seed[0]))!
      )
    ).toBe("35,00 – 85,00");
  });
});
