import {
  ORIGINAL_CATALOG,
  originalPriceOf,
} from "../../../.deprecated/originalCatalog";
import {
  ANA_DOCES_CATALOG,
  buildMenuProducts,
} from "src/data/productCatalog";

describe("preserved original catalog", () => {
  test("keeps the v1 values frozen", () => {
    expect(Object.isFrozen(ORIGINAL_CATALOG)).toBe(true);
    expect(originalPriceOf("Brownie Simples")).toBe("8,00");
    expect(originalPriceOf("Brownie Recheado")).toBe("12,00");
    expect(originalPriceOf("Bolo Caseiro")).toBe("35,00 – 80,00");
    expect(originalPriceOf("Mini Cookie — conjunto")).toBe("15,00 – 25,00");
  });

  test("does not overwrite the intentional current adjustments", () => {
    const live = buildMenuProducts(ANA_DOCES_CATALOG);
    expect(
      live.find(p => /brownie recheado/i.test(p._name))?.price
    ).toBe("14,00");
    expect(originalPriceOf("Brownie Recheado")).toBe("12,00");
  });
});
