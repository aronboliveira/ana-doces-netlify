import {
  applyTablePrices,
  maxPriceFor,
  PRICE_TABLE,
  priceFor,
} from "src/data/priceTable";
import { parseMenuConfig } from "src/config/menuConfig";

describe("frozen nested price table", () => {
  test("is recursively immutable", () => {
    expect(Object.isFrozen(PRICE_TABLE)).toBe(true);
    expect(Object.isFrozen(PRICE_TABLE["Bolos festivos"])).toBe(true);
  });

  test("stores plain prices and nested size records", () => {
    expect(priceFor("Cookie Recheado", "Ferrero Rocher®")).toBe("15,00");
    expect(
      priceFor("Geleias artesanais (Frutas da época)", "Frutas Vermelhas")
    ).toBe("40,00");
    expect(
      priceFor("Geleias artesanais (Frutas da época)", "Pêssego")
    ).toBe("35,00");
    expect(
      priceFor(
        "Bolos festivos",
        "Chocolate com Brigadeiro e Kit Kat®",
        "grande"
      )
    ).toBe("250,00");
    expect(
      priceFor("Bolos festivos", "Branco com Chantili e Morango", "pequeno")
    ).toBe("100,00");
    expect(
      priceFor("Bolos festivos", "Branco com Chantili e Morango", "médio")
    ).toBe("140,00");
    expect(
      priceFor("Bolos festivos", "Branco com Chantili e Morango", "grande")
    ).toBe("180,00");
    // Generic festivo flavors follow the new +40%/+80% defaults.
    expect(
      priceFor("Bolos festivos", "Brigadeiro Granulado", "médio")
    ).toBe("168,00");
    expect(priceFor("Bolos festivos", "Ouro Branco®", "grande")).toBe(
      "216,00"
    );
    expect(
      priceFor("Bolos festivos", "Brigadeiro com Morango", "pequeno")
    ).toBe("110,00");
    expect(
      priceFor("Bolos festivos", "Brigadeiro com Morango", "médio")
    ).toBe("150,00");
    expect(
      priceFor("Bolos festivos", "Brigadeiro com Morango", "grande")
    ).toBe("190,00");
    expect(priceFor("Cookie sem recheio", "Brown Butter")).toBe("12,00");
    expect(
      priceFor("Bolos caseiros e afetivos", "Banana", "pequeno")
    ).toBe("35,00");
    expect(
      priceFor("Bolos caseiros e afetivos", "Banana", "médio")
    ).toBe("45,00");
    expect(
      priceFor("Bolos caseiros e afetivos", "Banana", "grande")
    ).toBe("55,00");
  });

  test("uses the PATCH-3 absolute cake prices", () => {
    const product = "Bolos caseiros e afetivos";
    const expected: Record<string, [string, string, string]> = {
      "Banana Fit": ["45,00", "55,00", "65,00"],
      Café: ["50,00", "65,00", "80,00"],
      Cenoura: ["45,00", "55,00", "65,00"],
      Chocolate: ["45,00", "55,00", "65,00"],
      "Chocolate Fit": ["50,00", "60,00", "70,00"],
      Coco: ["45,00", "55,00", "70,00"],
      Formigueiro: ["40,00", "50,00", "60,00"],
      Laranja: ["40,00", "45,00", "50,00"],
      Limão: ["40,00", "45,00", "50,00"],
      "Maçã Fit": ["50,00", "60,00", "70,00"],
    };
    for (const [flavor, prices] of Object.entries(expected)) {
      expect(priceFor(product, flavor, "pequeno")).toBe(prices[0]);
      expect(priceFor(product, flavor, "médio")).toBe(prices[1]);
      expect(priceFor(product, flavor, "grande")).toBe(prices[2]);
    }
    // PATCH-5.1 gives Red Velvet its own fixed record.
    expect(priceFor(product, "Red Velvet", "pequeno")).toBe("60,00");
    expect(priceFor(product, "Red Velvet", "médio")).toBe("70,00");
    expect(priceFor(product, "Red Velvet", "grande")).toBe("80,00");
    // Limão Fit was removed from the live options.
    expect(priceFor(product, "Limão Fit", "pequeno")).toBeUndefined();
    expect(priceFor(product, "Limão", "pequeno")).toBe("40,00");
  });

  test("nests the PATCH-2 cakes under Bolos caseiros e afetivos", () => {
    const parent = "Bolos caseiros e afetivos";
    const nozes =
      "Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)";
    const churros =
      "Bolo de Churros com Cobertura de Mousse de Doce de Leite";
    expect(priceFor(parent, nozes, "pequeno")).toBe("45,00");
    expect(priceFor(parent, nozes, "médio")).toBe("70,00");
    expect(priceFor(parent, nozes, "grande")).toBe("85,00");
    expect(priceFor(parent, churros, "pequeno")).toBe("40,00");
    expect(priceFor(parent, churros, "médio")).toBe("55,00");
    expect(priceFor(parent, churros, "grande")).toBe("70,00");
    expect(priceFor(nozes, "grande")).toBeUndefined();
  });

  test("uses the PATCH-5.1 festivo prices and unprefixed labels", () => {
    const festa = "Bolos festivos";
    for (const [flavor, prices] of [
      ["Chocolate com Brigadeiro e Kit Kat®", ["150,00", "200,00", "250,00"]],
      ["Ferrero Rocher®", ["150,00", "200,00", "250,00"]],
      [
        "Chocolate com Doce de Leite, Kit Kat® e Kinder Bueno®",
        ["160,00", "210,00", "260,00"],
      ],
    ] as const)
      for (const [size, price] of [
        ["pequeno", prices[0]],
        ["médio", prices[1]],
        ["grande", prices[2]],
      ] as const)
        expect(priceFor(festa, flavor, size)).toBe(price);

    const velvet = "Red Velvet com Mousse de Chocolate Branco e Morango";
    expect(priceFor(festa, velvet, "pequeno")).toBeUndefined();
    expect(priceFor(festa, velvet, "médio")).toBe("100,00");
    expect(priceFor(festa, velvet, "grande")).toBe("140,00");
  });

  test("applies prices from DOM attributes", () => {
    const dialog = document.createElement("dialog");
    dialog.innerHTML = `
      <nav class="menuOpMenu">
        <li class="opLi" data-product-name="Bolos festivos" data-option-name="Chocolate com Brigadeiro e Kit Kat®">
          <span class="opSpanPrice">old</span>
        </li>
      </nav>`;
    document.body.appendChild(dialog);
    applyTablePrices(dialog, "médio");
    expect(dialog.querySelector(".opSpanPrice")?.innerText).toBe("R$ 200,00");
    document.body.removeChild(dialog);
  });

  test("derives the largest reachable price for a size", () => {
    expect(
      maxPriceFor(
        "Bolos festivos",
        [{ opName: "Chocolate com Brigadeiro e Kit Kat®", price: "150,00" }],
        "grande"
      )
    ).toBe(250);
  });
});

describe("admin price overlays", () => {
  const config = parseMenuConfig({
    version: 1,
    products: {
      "Geleias artesanais (Frutas da época)": {
        priceOverrides: { "Frutas Vermelhas": "50,00" },
      },
      "Bolos caseiros e afetivos": {
        priceOverrides: {
          Banana: { grande: "60,00" },
          "Bolo de Churros com Cobertura de Mousse de Doce de Leite": {
            grande: "80,00",
          },
        },
      },
    },
  })!;

  test("a flat override wins for every size", () => {
    expect(
      priceFor(
        "Geleias artesanais (Frutas da época)",
        "Frutas Vermelhas",
        undefined,
        config
      )
    ).toBe("50,00");
    expect(
      priceFor(
        "Geleias artesanais (Frutas da época)",
        "Frutas Vermelhas",
        "grande",
        config
      )
    ).toBe("50,00");
  });

  test("a size record override uses the requested size", () => {
    expect(
      priceFor("Bolos caseiros e afetivos", "Banana", "grande", config)
    ).toBe("60,00");
    // The record only supplies Grande; other sizes keep the bundled value.
    expect(
      priceFor("Bolos caseiros e afetivos", "Banana", "médio", config)
    ).toBe("45,00");
  });

  test("a size record keyed by the plain label applies to that size", () => {
    const flavor = "Bolo de Churros com Cobertura de Mousse de Doce de Leite";
    // The visible name has no size prefix, so label and flavor are the same
    // key; only the requested size changes.
    expect(
      priceFor("Bolos caseiros e afetivos", flavor, "pequeno", config)
    ).toBe("40,00");
    expect(
      priceFor("Bolos caseiros e afetivos", flavor, "grande", config)
    ).toBe("80,00");
  });

  test("applyTablePrices reads data-option-label and applies the overlay", () => {
    const dialog = document.createElement("dialog");
    dialog.innerHTML = `
      <nav class="menuOpMenu">
        <li class="opLi"
          data-product-name="Bolos caseiros e afetivos"
          data-option-name="Bolo de Churros com Cobertura de Mousse de Doce de Leite"
          data-option-label="Bolo de Churros com Cobertura de Mousse de Doce de Leite">
          <span class="opSpanPrice">old</span>
        </li>
      </nav>`;
    document.body.appendChild(dialog);
    applyTablePrices(dialog, "grande", config);
    expect(dialog.querySelector(".opSpanPrice")?.innerText).toBe("R$ 80,00");
    document.body.removeChild(dialog);
  });

  test("maxPriceFor reflects overrides", () => {
    expect(
      maxPriceFor(
        "Bolos caseiros e afetivos",
        [{ opName: "Banana", price: "50,00" }],
        "grande",
        config
      )
    ).toBe(60);
  });
});
