import type { SizeKey } from "../productOptions/sizePrices";

/** Absolute per-size prices for cake flavors whose values don't follow the
 * default size derivation (`.tmp/DEC-2026-NEW-PRICES-PATCH-3.md` and
 * `PATCH-5.1.md`). The card range and the frozen price table both read this
 * map, so the two can't drift apart. A missing size falls back to the bundled
 * table (the Red Velvet small festivo cake is intentionally absent). */
export type CakeSizePrice = Readonly<Partial<Record<SizeKey, string>>>;

const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/®/g, "")
    .toLowerCase()
    .trim();

const FIXED_CAKE_SIZE_PRICES: Readonly<
  Record<string, Readonly<Record<string, CakeSizePrice>>>
> =
  Object.freeze({
    "bolos caseiros e afetivos": Object.freeze({
      banana: Object.freeze({
        pequeno: "35,00",
        "médio": "45,00",
        grande: "55,00",
      }),
      "banana fit": Object.freeze({
        pequeno: "45,00",
        "médio": "55,00",
        grande: "65,00",
      }),
      cafe: Object.freeze({
        pequeno: "50,00",
        "médio": "65,00",
        grande: "80,00",
      }),
      cenoura: Object.freeze({
        pequeno: "45,00",
        "médio": "55,00",
        grande: "65,00",
      }),
      chocolate: Object.freeze({
        pequeno: "45,00",
        "médio": "55,00",
        grande: "65,00",
      }),
      "chocolate fit": Object.freeze({
        pequeno: "50,00",
        "médio": "60,00",
        grande: "70,00",
      }),
      coco: Object.freeze({
        pequeno: "45,00",
        "médio": "55,00",
        grande: "70,00",
      }),
      formigueiro: Object.freeze({
        pequeno: "40,00",
        "médio": "50,00",
        grande: "60,00",
      }),
      laranja: Object.freeze({
        pequeno: "40,00",
        "médio": "45,00",
        grande: "50,00",
      }),
      limao: Object.freeze({
        pequeno: "40,00",
        "médio": "45,00",
        grande: "50,00",
      }),
      "maca fit": Object.freeze({
        pequeno: "50,00",
        "médio": "60,00",
        grande: "70,00",
      }),
      "red velvet": Object.freeze({
        pequeno: "60,00",
        "médio": "70,00",
        grande: "80,00",
      }),
    }),
    "bolos festivos": Object.freeze({
      "branco com chantili e morango": Object.freeze({
        pequeno: "100,00",
        "médio": "140,00",
        grande: "180,00",
      }),
      "brigadeiro com morango": Object.freeze({
        pequeno: "110,00",
        "médio": "150,00",
        grande: "190,00",
      }),
      // Pequeno is sold neither displayed nor orderable (the dialog hides it
      // through its variation reducer), so no price is published here.
      "red velvet com mousse de chocolate branco e morango": Object.freeze({
        "médio": "100,00",
        grande: "140,00",
      }),
      "chocolate com brigadeiro e kit kat": Object.freeze({
        pequeno: "150,00",
        "médio": "200,00",
        grande: "250,00",
      }),
      "ferrero rocher": Object.freeze({
        pequeno: "150,00",
        "médio": "200,00",
        grande: "250,00",
      }),
      "chocolate com doce de leite, kit kat e kinder bueno": Object.freeze({
        pequeno: "160,00",
        "médio": "210,00",
        grande: "260,00",
      }),
    }),
  });

/** Returns the fixed size record for a cake flavor, or `undefined` when the
 * flavor keeps the default size derivation. Accents, `®`, case and spacing
 * are ignored so the lookup survives copy edits in the catalog. */
export function fixedCakeSizePrices(
  productName: string | undefined,
  flavor: string | undefined
): CakeSizePrice | undefined {
  if (!productName || !flavor) return undefined;
  return FIXED_CAKE_SIZE_PRICES[normalize(productName)]?.[normalize(flavor)];
}
