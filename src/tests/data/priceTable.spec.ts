import {
  applyTablePrices,
  maxPriceFor,
  PRICE_TABLE,
  priceFor,
} from "src/data/priceTable";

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
