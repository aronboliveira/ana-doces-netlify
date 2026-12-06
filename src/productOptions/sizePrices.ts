import type { ProductOption } from "../declarations/classes";

export type SizeKey = "pequeno" | "médio" | "grande";

const SIZES: readonly SizeKey[] = ["pequeno", "médio", "grande"];
const SIZE_PREFIX: Record<SizeKey, RegExp> = {
  pequeno: /^pequeno\s*[—-]\s*/i,
  médio: /^m(é|e)dio\s*[—-]\s*/i,
  grande: /^grande\s*[—-]\s*/i,
};

export function normalizeSize(value: string): SizeKey | undefined {
  const normalized = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (normalized === "pequena") return "pequeno";
  if (normalized === "media") return "médio";
  return SIZES.find(size =>
    size.normalize("NFD").replace(/[\u0300-\u036f]/g, "") === normalized
  );
}

export const parsePrice = (raw: string): number =>
  Number.parseFloat(raw.replace(/[^\d,]/g, "").replace(",", "."));

/** Deep-freezes the map and every nested size map. */
function deepFreeze<T>(value: T): Readonly<T> {
  if (value instanceof Map)
    value.forEach(entry => {
      if (entry instanceof Map) deepFreeze(entry);
    });
  return Object.freeze(value);
}

/** One frozen price table per options array, reused for the whole session. */
const sessionPriceTables = new WeakMap<
  ReadonlyArray<ProductOption | undefined>,
  ReadonlyMap<string, ReadonlyMap<SizeKey, number>>
>();

/** Flavor → size → catalog price. Frozen, and computed only once per session
 * for each options array identity (instead of rebuilt on every render). */
export function buildSizePriceMap(
  options: ReadonlyArray<ProductOption | undefined>
): ReadonlyMap<string, ReadonlyMap<SizeKey, number>> {
  const cached = sessionPriceTables.get(options);
  if (cached) return cached;

  const map = new Map<string, Map<SizeKey, number>>();
  for (const option of options ?? []) {
    const name = option?.opName ?? "";
    const price = parsePrice(option?.price ?? "");
    if (!name || !Number.isFinite(price)) continue;
    const size = SIZES.find(key => SIZE_PREFIX[key].test(name));
    const flavor = (size ? name.replace(SIZE_PREFIX[size], "") : name).trim();
    if (!map.has(flavor)) map.set(flavor, new Map());
    if (size) map.get(flavor)!.set(size, price);
  }
  const frozen = deepFreeze(map);
  sessionPriceTables.set(options, frozen);
  return frozen;
}

/** Hides size-specific rows that don't match the active radio; generic rows
 * (no size prefix) stay visible. Prices are never rewritten here. */
export function applySizeFilter(dialog: HTMLElement, size: SizeKey): void {
  dialog.querySelectorAll<HTMLElement>(".menuOpMenu .opLi").forEach(row => {
    const name = row.querySelector(".opSpanName")?.textContent?.trim() ?? "";
    const rowSize = SIZES.find(key => SIZE_PREFIX[key].test(name));
    row.hidden = Boolean(rowSize && rowSize !== size);
  });
}

/** Rewrites each size-prefixed row's displayed price from the memoized Map for
 * the active size. Generic rows keep their own catalog price. */
export function applySizePrices(
  dialog: HTMLElement,
  map: ReadonlyMap<string, ReadonlyMap<SizeKey, number>>,
  size: SizeKey
): void {
  const format = (value: number) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 2,
    }).format(value);
  dialog.querySelectorAll<HTMLElement>(".menuOpMenu .opLi").forEach(row => {
    const name = row.querySelector(".opSpanName")?.textContent?.trim() ?? "";
    const rowSize = SIZES.find(key => SIZE_PREFIX[key].test(name));
    if (!rowSize) {
      // Generic options (no size prefix) only change on Grande: +10%.
      if (size !== "grande") return;
      const priceEl = row.querySelector<HTMLElement>(".opSpanPrice");
      if (!priceEl) return;
      const base = parsePrice(priceEl.dataset.basePrice ?? priceEl.innerText);
      if (Number.isFinite(base)) priceEl.innerText = format(base * 1.1);
      return;
    }
    const flavor = name.replace(SIZE_PREFIX[rowSize], "").trim();
    const price = map.get(flavor)?.get(size);
    if (price === undefined) return;
    const priceEl = row.querySelector<HTMLElement>(".opSpanPrice");
    if (priceEl) priceEl.innerText = format(price);
  });
}

/** Largest catalog price reachable for a given size, including generic rows. */
export function maxPriceForSize(
  map: ReadonlyMap<string, ReadonlyMap<SizeKey, number>>,
  options: ReadonlyArray<ProductOption | undefined>,
  size: SizeKey
): number {
  const values: number[] = [];
  for (const option of options ?? []) {
    const name = option?.opName ?? "";
    const rowSize = SIZES.find(key => SIZE_PREFIX[key].test(name));
    if (rowSize && rowSize !== size) continue;
    const price = parsePrice(option?.price ?? "");
    if (!Number.isFinite(price)) continue;
    values.push(!rowSize && size === "grande" ? price * 1.1 : price);
  }
  for (const bySize of map.values()) {
    const price = bySize.get(size);
    if (price !== undefined) values.push(price);
  }
  return Math.max(0, ...values);
}
