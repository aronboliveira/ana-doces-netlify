export type SizeKey = "pequeno" | "médio" | "grande";

export const SIZES: readonly SizeKey[] = ["pequeno", "médio", "grande"];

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
  return SIZES.find(
    size =>
      size.normalize("NFD").replace(/[\u0300-\u036f]/g, "") === normalized
  );
}

export const parsePrice = (raw: string): number =>
  Number.parseFloat(raw.replace(/[^\d,]/g, "").replace(",", "."));

/** Splits a catalog option name into its flavor and optional size prefix. */
export function splitSize(name: string): { flavor: string; size?: SizeKey } {
  const size = SIZES.find(key => SIZE_PREFIX[key].test(name));
  return {
    flavor: (size ? name.replace(SIZE_PREFIX[size], "") : name).trim(),
    size,
  };
}

/** Hides size-specific rows that don't match the active radio; generic rows
 * (no size prefix) stay visible. */
export function applySizeFilter(dialog: HTMLElement, size: SizeKey): void {
  dialog.querySelectorAll<HTMLElement>(".menuOpMenu .opLi").forEach(row => {
    const name = row.querySelector(".opSpanName")?.textContent?.trim() ?? "";
    const { size: rowSize } = splitSize(name);
    row.hidden = Boolean(rowSize && rowSize !== size);
  });
}
