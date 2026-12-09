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
    ).toBe("35,00");
    expect(
      priceFor("Geleias artesanais (Frutas da época)", "Pêssego")
    ).toBe("45,00");
    expect(
      priceFor(
        "Bolos festivos",
        "Chocolate com Brigadeiro e Kit Kat®",
        "grande"
      )
    ).toBe("250,00");
    expect(
      priceFor("Bolos festivos", "Branco com Chantili e Morango", "pequeno")
    ).toBe("280,00");
    expect(
      priceFor("Bolos festivos", "Branco com Chantili e Morango", "médio")
    ).toBe("294,00");
    expect(
      priceFor("Bolos festivos", "Branco com Chantili e Morango", "grande")
    ).toBe("308,00");
    expect(
      priceFor("Bolos festivos", "Brigadeiro Granulado", "médio")
    ).toBe("126,00");
    expect(priceFor("Bolos festivos", "Ouro Branco®", "grande")).toBe(
      "132,00"
    );
    expect(
      priceFor("Bolos festivos", "Brigadeiro com Morango", "pequeno")
    ).toBe("90,00");
    expect(
      priceFor("Bolos festivos", "Brigadeiro com Morango", "médio")
    ).toBe("94,50");
    expect(
      priceFor("Bolos festivos", "Brigadeiro com Morango", "grande")
    ).toBe("99,00");
    expect(
      priceFor("Bolos caseiros e afetivos", "Banana", "pequeno")
    ).toBe("50,00");
    expect(
      priceFor("Bolos caseiros e afetivos", "Banana", "médio")
    ).toBe("52,50");
    expect(
      priceFor("Bolos caseiros e afetivos", "Banana", "grande")
    ).toBe("55,00");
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
          "Grande — Bolo de Churros com Cobertura de Mousse de Doce de Leite":
            "80,00",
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
    ).toBe("52,50");
  });

  test("the full option label takes precedence over the flavor", () => {
    const flavor = "Bolo de Churros com Cobertura de Mousse de Doce de Leite";
    expect(
      priceFor("Bolos caseiros e afetivos", flavor, "grande", config)
    ).toBe("70,00");
    expect(
      priceFor(
        "Bolos caseiros e afetivos",
        flavor,
        "grande",
        config,
        `Grande — ${flavor}`
      )
    ).toBe("80,00");
  });

  test("applyTablePrices reads data-option-label and applies the overlay", () => {
    const dialog = document.createElement("dialog");
    dialog.innerHTML = `
      <nav class="menuOpMenu">
        <li class="opLi"
          data-product-name="Bolos caseiros e afetivos"
          data-option-name="Bolo de Churros com Cobertura de Mousse de Doce de Leite"
          data-option-label="Grande — Bolo de Churros com Cobertura de Mousse de Doce de Leite">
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
