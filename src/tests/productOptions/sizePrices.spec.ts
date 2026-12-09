import {
  applySizeFilter,
  normalizeSize,
  optionSize,
  splitSize,
} from "src/productOptions/sizePrices";

describe("size helpers", () => {
  test("normalizes accented and URL-encoded size values", () => {
    expect(normalizeSize("médio")).toBe("médio");
    expect(normalizeSize("media")).toBe("médio");
    expect(normalizeSize("pequena")).toBe("pequeno");
    expect(normalizeSize("grande")).toBe("grande");
  });

  test("splits size prefixes from option names", () => {
    expect(splitSize("Grande — Bolo X")).toEqual({
      flavor: "Bolo X",
      size: "grande",
    });
    expect(splitSize("Bolo genérico")).toEqual({
      flavor: "Bolo genérico",
      size: undefined,
    });
  });

  test("prefers declared size metadata over a legacy name prefix", () => {
    expect(optionSize("Bolo de Churros", "médio")).toEqual({
      flavor: "Bolo de Churros",
      size: "médio",
    });
    expect(optionSize("Grande — Bolo X", "pequeno")).toEqual({
      flavor: "Bolo X",
      size: "pequeno",
    });
    expect(optionSize("Bolo genérico")).toEqual({
      flavor: "Bolo genérico",
      size: undefined,
    });
  });

  test("filters rows to the active size, keeping generic ones", () => {
    const dialog = document.createElement("dialog");
    dialog.innerHTML = `
      <nav class="menuOpMenu">
        <li class="opLi"><strong class="opSpanName">Pequeno — Bolo X</strong></li>
        <li class="opLi"><strong class="opSpanName">Grande — Bolo X</strong></li>
        <li class="opLi"><strong class="opSpanName">Bolo genérico</strong></li>
      </nav>`;
    document.body.appendChild(dialog);
    applySizeFilter(dialog, "grande");
    const rows = Array.from(dialog.querySelectorAll<HTMLElement>(".opLi"));
    expect(rows.map(row => row.hidden)).toEqual([true, false, false]);
    document.body.removeChild(dialog);
  });

  test("filters unprefixed rows using data-size", () => {
    const dialog = document.createElement("dialog");
    dialog.innerHTML = `
      <nav class="menuOpMenu">
        <li class="opLi" data-size="pequeno"><strong class="opSpanName">Bolo de Churros</strong></li>
        <li class="opLi" data-size="médio"><strong class="opSpanName">Bolo de Churros</strong></li>
        <li class="opLi" data-size="grande"><strong class="opSpanName">Bolo de Churros</strong></li>
      </nav>`;
    document.body.appendChild(dialog);
    applySizeFilter(dialog, "médio");
    const rows = Array.from(dialog.querySelectorAll<HTMLElement>(".opLi"));
    expect(rows.map(row => row.hidden)).toEqual([true, false, true]);
    document.body.removeChild(dialog);
  });

  test("treats unknown size metadata as generic instead of hiding the row", () => {
    expect(optionSize("Bolo de Churros", "gigante")).toEqual({
      flavor: "Bolo de Churros",
      size: undefined,
    });
    const dialog = document.createElement("dialog");
    dialog.innerHTML = `
      <nav class="menuOpMenu">
        <li class="opLi" data-size="gigante"><strong class="opSpanName">Bolo X</strong></li>
      </nav>`;
    document.body.appendChild(dialog);
    applySizeFilter(dialog, "pequeno");
    expect(dialog.querySelector<HTMLElement>(".opLi")?.hidden).toBe(false);
    document.body.removeChild(dialog);
  });
});
