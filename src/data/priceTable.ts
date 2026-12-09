import { ANA_DOCES_CATALOG } from "./productCatalog";
import type { ProductCatalog } from "../declarations/interfaces";
import { parsePrice, splitSize, type SizeKey } from "../productOptions/sizePrices";
import { getPriceOverride, type MenuConfig } from "../config/menuConfig";
import { caseiroSizePrices } from "./cakeSizePrices";

export type PriceLeaf = string;
export interface PriceNode {
  readonly [optionOrSize: string]: PriceLeaf | PriceNode;
}

/** Recursively freezes every nested object in the table. */
export function deepFreeze<T>(value: T): Readonly<T> {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(entry => {
      if (typeof entry === "object" && entry !== null) deepFreeze(entry);
    });
  }
  return Object.freeze(value);
}

const format = (value: number): PriceLeaf =>
  value.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const SIZE_PREFIX: Record<SizeKey, RegExp> = {
  pequeno: /^pequeno\s*[—-]\s*/i,
  médio: /^m(é|e)dio\s*[—-]\s*/i,
  grande: /^grande\s*[—-]\s*/i,
};

/** Products whose options are toggled by Pequeno/Médio/Grande radios. */
const hasGenericSizes = (product: string): boolean =>
  /caseiro|afetiv|festiv/i.test(product);

/** Flavors marked "same absolute increment as pequeno" in
 * `.tmp/DEC-2026-NEW-PRICES.md` follow the default size rule instead of a
 * fixed exception price. */
const DEFAULT_INCREMENT_FLAVORS = new Set(["Brigadeiro com Morango"]);

function applyDefaultIncrements(
  table: Record<string, Record<string, PriceLeaf | Record<string, PriceLeaf>>>
): void {
  for (const node of Object.values(table)) {
    for (const [flavor, value] of Object.entries(node)) {
      if (!DEFAULT_INCREMENT_FLAVORS.has(flavor)) continue;
      if (typeof value === "string") continue;
      const base = Math.min(...Object.values(value).map(parsePrice));
      if (!Number.isFinite(base)) continue;
      node[flavor] = {
        pequeno: format(base),
        médio: format(base * 1.05),
        grande: format(base * 1.1),
      };
    }
  }
}

function buildPriceTable(catalog: ProductCatalog): Readonly<Record<string, PriceNode>> {
  const table: Record<string, Record<string, PriceLeaf | Record<string, PriceLeaf>>> = {};
  for (const seed of catalog) {
    const product = seed[0];
    const node: Record<string, PriceLeaf | Record<string, PriceLeaf>> = {};
    for (const option of seed[4] ?? []) {
      const rawName = option.opName;
      const value = parsePrice(option.price);
      if (!rawName || !Number.isFinite(value)) continue;
      const size = (Object.keys(SIZE_PREFIX) as SizeKey[]).find(key =>
        SIZE_PREFIX[key].test(rawName)
      );
      const name = (size ? rawName.replace(SIZE_PREFIX[size], "") : rawName).trim();
      if (size) {
        if (!node[name] || typeof node[name] === "string") node[name] = {};
        (node[name] as Record<string, PriceLeaf>)[size] = format(value);
      } else if (hasGenericSizes(product)) {
        // PATCH-3 flavors carry absolute per-size prices; the rest have no
        // explicit size rows and derive each level from the base price,
        // keeping Grande at the accepted +10%.
        const fixed = caseiroSizePrices(product, name);
        node[name] = fixed
          ? { ...fixed }
          : {
              pequeno: format(value),
              médio: format(value * 1.05),
              grande: format(value * 1.1),
            };
      } else node[name] = format(value);
    }
    table[product] = node;
  }
  applyDefaultIncrements(table);
  return deepFreeze(table);
}

/** The single, read-only pseudo-backend table: product → option → price or
 * product → option → size → price. Frozen once at module load. */
export const PRICE_TABLE = buildPriceTable(ANA_DOCES_CATALOG);

/** Reads a price using attributes placed on the option row in the DOM.
 * Admin overrides take precedence over the frozen table; a size record that
 * omits the requested size falls back to the bundled table value. */
export function priceFor(
  productName: string | undefined,
  optionName: string | undefined,
  size?: SizeKey,
  config?: MenuConfig,
  optionLabel?: string
): PriceLeaf | undefined {
  if (!productName || !optionName) return undefined;
  const override = getPriceOverride(
    config,
    productName,
    optionLabel ?? optionName,
    optionName
  );
  if (override !== undefined) {
    if (typeof override === "string") return override;
    const scoped = size ? override[size] : undefined;
    if (scoped !== undefined) return scoped;
  }
  const node = PRICE_TABLE[productName]?.[optionName];
  if (node === undefined) return undefined;
  if (typeof node === "string") return node;
  const selected = size && node[size];
  return typeof selected === "string" ? selected : undefined;
}

/** Largest reachable price for a product at a given size, after overrides. */
export function maxPriceFor(
  productName: string,
  options: ReadonlyArray<{ opName: string; price: string } | undefined>,
  size: SizeKey,
  config?: MenuConfig
): number {
  const values = (options ?? []).flatMap(option => {
    if (!option) return [];
    const { flavor } = splitSize(option.opName);
    const price = priceFor(productName, flavor, size, config, option.opName);
    return price ? [parsePrice(price)] : [];
  });
  return Math.max(0, ...values);
}

/** Applies the active size price to every option row, reading its data attrs. */
export function applyTablePrices(
  dialog: HTMLElement | null | undefined,
  size: SizeKey,
  config?: MenuConfig
): void {
  if (!dialog) return;
  dialog.querySelectorAll<HTMLElement>(".menuOpMenu .opLi").forEach(row => {
    const price = priceFor(
      row.dataset.productName,
      row.dataset.optionName,
      size,
      config,
      row.dataset.optionLabel
    );
    const priceEl = row.querySelector<HTMLElement>(".opSpanPrice");
    if (price && priceEl) priceEl.innerText = `R$ ${price}`;
  });
}
