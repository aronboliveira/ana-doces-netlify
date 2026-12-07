import {
  applySizeFilter,
  normalizeSize,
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
});
