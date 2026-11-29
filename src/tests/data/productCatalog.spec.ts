import {
  ANA_DOCES_CATALOG,
  buildMenuProducts,
} from "src/data/productCatalog";

describe("live product catalog", () => {
  test("the typed seed builds one Product per entry", () => {
    const products = buildMenuProducts(ANA_DOCES_CATALOG);
    expect(products).toHaveLength(ANA_DOCES_CATALOG.length);
    expect(products.length).toBeGreaterThan(10);
  });

  test("keeps the values verified in the browser (Brownie Recheado R$ 12,00)", () => {
    const brownie = buildMenuProducts(ANA_DOCES_CATALOG).find(
      product => /brownie recheado/i.test(product._name)
    );
    expect(brownie).toBeDefined();
    expect(brownie?.price.replace(/\u00a0/g, " ")).toContain("12,00");
  });
});
