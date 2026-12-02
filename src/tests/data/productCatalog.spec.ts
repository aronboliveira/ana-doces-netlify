import {
  ANA_DOCES_CATALOG,
  buildMenuProducts,
  priceRange,
} from "src/data/productCatalog";
import {
  DEPRECATED_PRODUCTS,
  DEPRECATED_SUBOPTIONS,
} from "src/data/deprecatedProducts";
import { ASSET_PATHS } from "src/config/assetPaths";

const products = buildMenuProducts(ANA_DOCES_CATALOG);
const find = (name: RegExp) => products.find(p => name.test(p._name));

describe("live product catalog", () => {
  test("builds one Product per active entry", () => {
    expect(products).toHaveLength(ANA_DOCES_CATALOG.length);
    expect(products.length).toBeGreaterThanOrEqual(8);
  });

  test("derives card ranges from fully priced sub-items", () => {
    expect(find(/cookie recheado/i)?.price).toBe("14,00 – 15,00");
    expect(find(/tabuleiro de brownie/i)?.price).toBe("95,00 – 120,00");
    expect(find(/bolos caseiros ou afetivos/i)?.price).toBe("120,00 – 280,00");
    expect(priceRange(ANA_DOCES_CATALOG[0])).toBe("95,00 – 120,00");
  });

  test("sorts the brownie tray next to the other brownie items", () => {
    const names = products.map(p => p._name);
    const tray = names.findIndex(name => /tabuleiro de brownie/i.test(name));
    const brownie = names.findIndex(name => /brownie recheado/i.test(name));
    expect(Math.abs(tray - brownie)).toBeLessThanOrEqual(2);
  });

  test("keeps footnotes and new/updated products", () => {
    expect(find(/brownie recheado/i)?.footnote).toBe(
      "Quantidade mínima de 6 unidades (fornada)"
    );
    expect(find(/brownie recheado/i)?.price).toBe("14,00");
    const mini = find(/mini brownie \(sem recheio\)/i);
    expect(mini?.price).toBe("25,00");
    expect(mini?.imgSrc).toBe(ASSET_PATHS.img.products.brownieSimples);
    expect(mini?.footnote).toBe("Quantidade mínima 2 saquinhos");
    expect(find(/geleias artesanais/i)?._name).toBe(
      "Geleias artesanais (Frutas da época)"
    );
    expect(find(/geleias artesanais/i)?.price).toBe("35,00 – 45,00");
  });

  test("retired cake sub-options are absent from Bolo Caseiro but recoverable", () => {
    const bolo = products.find(p => /^bolo caseiro$/i.test(p._name));
    expect(bolo).toBeDefined();
    for (const option of ["Cenoura Fit", "Morango"])
      expect(bolo?.options.some(o => o.opName === option)).toBe(false);
    for (const option of ["Cenoura Fit", "Morango"])
      expect(DEPRECATED_SUBOPTIONS.some(o => o[0] === option)).toBe(true);
  });

  test("retired Bolo de Festa sub-options are absent and recoverable", () => {
    const cake = products.find(p => /^bolos caseiros ou afetivos$/i.test(p._name));
    expect(cake).toBeDefined();
    for (const option of [
      "Branco com Mousse de Chocolate Branco e Framboesa",
      "Brigadeiro Confeitado e Morango",
      "Chocolate com Mousse de Ninho®, Nutella® e Morango",
    ]) {
      expect(cake?.options.some(o => o.opName === option)).toBe(false);
      expect(DEPRECATED_SUBOPTIONS.some(o => o[0] === option)).toBe(true);
    }
  });

  test("retired products live in the deprecated record, not the live menu", () => {
    const liveNames = products.map(p => p._name).join(" ");
    for (const name of [
      "Bolo de Pote",
      "Palha Gourmet",
      "Pavê de Pote",
      "Taça Recheada",
      "Torta Gelada",
      "Travessa Recheada",
      "Copo da Felicidade",
      "Mini Brownie Recheado",
    ]) {
      expect(liveNames).not.toContain(name);
      expect(
        DEPRECATED_PRODUCTS.some(
          p => typeof p[0] === "string" && p[0].includes(name)
        )
      ).toBe(true);
    }
  });
});
