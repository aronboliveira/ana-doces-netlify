import type { SizeKey } from "../productOptions/sizePrices";

/** Absolute per-size prices for the flavors of `Bolos caseiros e afetivos`
 * whose values don't follow the default +0%/+5%/+10% derivation
 * (`.tmp/DEC-2026-NEW-PRICES-PATCH-3.md`). The card range and the frozen
 * price table both read this map, so the two can't drift apart. */
export type CakeSizePrice = Readonly<Record<SizeKey, string>>;

const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const CASEIRO_PRODUCT = "bolos caseiros e afetivos";

const CASEIRO_SIZE_PRICES: Readonly<Record<string, CakeSizePrice>> =
  Object.freeze({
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
  });

/** Returns the fixed size record for a caseiro flavor, or `undefined` when the
 * flavor keeps the default size derivation. Accents, case and punctuation are
 * ignored so the lookup survives copy edits in the catalog. */
export function caseiroSizePrices(
  productName: string | undefined,
  flavor: string | undefined
): CakeSizePrice | undefined {
  if (!productName || !flavor) return undefined;
  if (normalize(productName) !== CASEIRO_PRODUCT) return undefined;
  return CASEIRO_SIZE_PRICES[normalize(flavor)];
}
