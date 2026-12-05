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

/** Flavor → size → catalog price, built once from the options prop. */
export function buildSizePriceMap(
  options: ReadonlyArray<ProductOption | undefined>
): Map<string, Map<SizeKey, number>> {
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
  return map;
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
    if (Number.isFinite(price)) values.push(price);
  }
  for (const bySize of map.values()) {
    const price = bySize.get(size);
    if (price !== undefined) values.push(price);
  }
  return Math.max(0, ...values);
}
