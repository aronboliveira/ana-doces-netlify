import { ProductOption } from "src/declarations/classes";
import {
  applySizeFilter,
  buildSizePriceMap,
  maxPriceForSize,
  normalizeSize,
} from "src/productOptions/sizePrices";

const options = [
  new ProductOption("Pequeno — Bolo X", "150,00", "desc", "01"),
  new ProductOption("Médio — Bolo X", "200,00", "desc", "02"),
  new ProductOption("Grande — Bolo X", "250,00", "desc", "03"),
  new ProductOption("Bolo genérico", "120,00", "desc", "04"),
];

describe("size price map", () => {
  test("normalizes accented and URL-encoded size values", () => {
    expect(normalizeSize("médio")).toBe("médio");
    expect(normalizeSize("media")).toBe("médio");
    expect(normalizeSize("pequena")).toBe("pequeno");
    expect(normalizeSize("grande")).toBe("grande");
  });

  test("builds flavor → size → price once and derives the active max", () => {
    const map = buildSizePriceMap(options);
    expect(map.get("Bolo X")?.get("grande")).toBe(250);
    expect(maxPriceForSize(map, options, "pequeno")).toBe(150);
    expect(maxPriceForSize(map, options, "grande")).toBe(250);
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
