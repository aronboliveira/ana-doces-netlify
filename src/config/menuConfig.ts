import { imgPath } from "./assetPaths";

/** Schema version understood by this build. The sender app must publish this
 * exact version; an unknown version is rejected so the bundled catalog is used
 * instead of silently applying a schema the frontend doesn't understand. */
export const MENU_CONFIG_VERSION = 1;

/** Price slot for a product option. Keys are optional so an admin can publish
 * only the sizes that changed. */
export type MenuPriceSize = "pequeno" | "médio" | "grande";
export type MenuSizePrice = Partial<Record<MenuPriceSize, string>>;

/** A flat string applies to every size of the option; an object sets absolute
 * per-size prices (already-final values, no +5%/+10% derivation applied). */
export type MenuPriceOverride = string | MenuSizePrice;

/** Editorial override for a single product. Every field is optional; absent
 * fields keep the bundled catalog value. */
export interface MenuProductOverride {
  readonly unavailable?: boolean;
  readonly unavailableText?: string;
  /** Flat card price for a product that has no options (e.g. the mini
   * brownie jars/bags). Ignored when the product has options; use
   * `priceOverrides` there so the card and the dialog stay in agreement. */
  readonly price?: string;
  /** Keyed by the option label (e.g. "Pequeno — Bolo de Nozes…") or by its
   * flavor (e.g. "Banana"). See `getPriceOverride` for the lookup order. */
  readonly priceOverrides?: Readonly<Record<string, MenuPriceOverride>>;
  /** Filename under `/img/` (e.g. "regular-cookie.webp"). Never a full URL. */
  readonly imageOverride?: string;
}

/** Immutable snapshot published by the admin/sender app. */
export interface MenuConfig {
  readonly version: number;
  readonly products: Readonly<Record<string, MenuProductOverride>>;
}

export type MenuConfigStatus = "idle" | "loading" | "ready" | "fallback";

export const EMPTY_MENU_CONFIG: MenuConfig = Object.freeze({
  version: MENU_CONFIG_VERSION,
  products: Object.freeze({}) as Readonly<Record<string, MenuProductOverride>>,
});

/** Endpoint published by the sender app. Overridable from the root `.env`
 * (`menu_config_url`), so pointing at R2, a Netlify function, or a static
 * snapshot is a config change, not a code change. */
const configuredUrl =
  typeof process !== "undefined" ? process.env.menu_config_url : undefined;
export const MENU_CONFIG_URL =
  (configuredUrl && configuredUrl.trim()) || "/api/menu-config";

/** Opt-in switch (`menu_config_enabled=1`). Until the sender app exists the
 * default offline build must not probe anything: a request to a missing
 * `/api/menu-config` only produces a console warning for the visitor.
 * Read at call time so tests can toggle it without re-importing the module. */
export const menuConfigEnabled = (): boolean =>
  typeof process !== "undefined" && process.env.menu_config_enabled === "1";

const configuredTimeout =
  typeof process !== "undefined"
    ? process.env.menu_config_timeout_ms
    : undefined;
const parsedTimeout = Number.parseInt(configuredTimeout ?? "", 10);
export const MENU_CONFIG_TIMEOUT_MS =
  Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 3000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const normalizeText = (value: string): string =>
  value.trim().replace(/\s+/g, " ");

/** Stable, human-readable key for a product. Removes brands/accent marks and
 * collapses punctuation, so "Bolo de Ferrero Rocher®" and
 * "bolo de ferrero rocher" resolve to the same override. */
export function menuProductKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/®/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Accepts the accented and unaccented spellings used by the sender app. */
export function normalizeMenuSize(value: string): MenuPriceSize | undefined {
  const normalized = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (normalized === "pequeno" || normalized === "pequena") return "pequeno";
  if (
    normalized === "medio" ||
    normalized === "media" ||
    normalized === "médio" ||
    normalized === "média"
  )
    return "médio";
  if (normalized === "grande") return "grande";
  return undefined;
}

const PRICE_PATTERN = /^(?:R\$\s*)?\d{1,5}(?:[.,]\d{1,2})?$/i;

/** Validates a price and canonicalizes it to the "12,50" shape used by the
 * catalog. Returns `undefined` for anything that isn't a safe amount. */
export function parsePriceValue(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!PRICE_PATTERN.test(trimmed)) return undefined;
  return trimmed.replace(/^R\$\s*/i, "").replace(/\./g, ",");
}

function parseSizePrice(value: unknown): MenuSizePrice | undefined {
  if (!isRecord(value)) return undefined;
  const result: MenuSizePrice = {};
  for (const [key, raw] of Object.entries(value)) {
    const size = normalizeMenuSize(key);
    if (!size) continue;
    const price = parsePriceValue(raw);
    if (price !== undefined) result[size] = price;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function parsePriceOverrides(
  value: unknown
): Readonly<Record<string, MenuPriceOverride>> | undefined {
  if (!isRecord(value)) return undefined;
  const result: Record<string, MenuPriceOverride> = {};
  for (const [label, raw] of Object.entries(value)) {
    const key = normalizeText(label);
    if (!key) continue;
    if (typeof raw === "string") {
      const price = parsePriceValue(raw);
      if (price !== undefined) result[key] = price;
      continue;
    }
    const sizes = parseSizePrice(raw);
    if (sizes) result[key] = sizes;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

const SAFE_IMAGE_NAME =
  /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:webp|png|jpe?g|avif)$/i;

/** Filename-only allowlist: no directories, no traversal, no external URLs. */
export function safeImageFileName(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const name = value.trim();
  if (!name || name.includes("..") || /[/\\]/.test(name)) return undefined;
  return SAFE_IMAGE_NAME.test(name) ? name : undefined;
}

/** Resolves a validated filename against the centralized `/img/` root. */
export function resolveImageOverride(value: unknown): string | undefined {
  const name = safeImageFileName(value);
  return name ? imgPath(name) : undefined;
}

function parseProductOverride(value: unknown): MenuProductOverride | null {
  if (!isRecord(value)) return null;
  const override: {
    -readonly [K in keyof MenuProductOverride]: MenuProductOverride[K];
  } = {};

  if (typeof value.unavailable === "boolean")
    override.unavailable = value.unavailable;

  if (typeof value.unavailableText === "string") {
    const text = normalizeText(value.unavailableText);
    if (text) override.unavailableText = text.slice(0, 120);
  }

  const priceOverrides = parsePriceOverrides(value.priceOverrides);
  if (priceOverrides) override.priceOverrides = priceOverrides;

  const flatPrice = parsePriceValue(value.price);
  if (flatPrice) override.price = flatPrice;

  const imageOverride = safeImageFileName(value.imageOverride);
  if (imageOverride) override.imageOverride = imageOverride;

  return override;
}

/** Validates an untrusted payload. Returns `null` when the payload can't be
 * used at all (wrong version, missing `products`, non-object), which makes the
 * caller fall back to the bundled catalog. Individual malformed product
 * entries are skipped rather than poisoning the whole snapshot. */
export function parseMenuConfig(raw: unknown): MenuConfig | null {
  if (!isRecord(raw)) return null;
  if (raw.version !== MENU_CONFIG_VERSION) return null;
  if (!isRecord(raw.products)) return null;

  const products: Record<string, MenuProductOverride> = {};
  for (const [name, value] of Object.entries(raw.products)) {
    const key = menuProductKey(name);
    if (!key) continue;
    const override = parseProductOverride(value);
    if (override) products[key] = override;
  }

  return Object.freeze({
    version: MENU_CONFIG_VERSION,
    products: Object.freeze(products),
  });
}

/** Looks a product up by its normalized key, falling back to the raw name for
 * hand-authored fixtures. */
export function getProductOverride(
  config: MenuConfig | null | undefined,
  productName: string | undefined
): MenuProductOverride | undefined {
  if (!config || !productName) return undefined;
  return (
    config.products[menuProductKey(productName)] ?? config.products[productName]
  );
}

const normalizeLookupKey = (value: string): string =>
  normalizeText(value).toLocaleLowerCase("pt-BR");

/** Override lookup order: exact option label first, then its flavor, then a
 * case/space-insensitive comparison. This lets the sender app key a size row
 * either by "Grande — Bolo de X" or by the shorter "Bolo de X". */
export function getPriceOverride(
  config: MenuConfig | null | undefined,
  productName: string | undefined,
  optionLabel: string | undefined,
  optionFlavor?: string
): MenuPriceOverride | undefined {
  const map = getProductOverride(config, productName)?.priceOverrides;
  if (!map) return undefined;

  const candidates = [optionLabel, optionFlavor].filter(
    (value): value is string => Boolean(value)
  );
  for (const candidate of candidates) {
    const direct = map[candidate];
    if (direct !== undefined) return direct;
  }

  const wanted = new Set(candidates.map(normalizeLookupKey));
  for (const [key, value] of Object.entries(map)) {
    if (wanted.has(normalizeLookupKey(key))) return value;
  }
  return undefined;
}

export interface FetchMenuConfigOptions {
  url?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

/** Fetches and validates the snapshot once. Any failure (no fetch, network
 * error, timeout, non-2xx, non-JSON, invalid schema) resolves to `null`, which
 * means "keep using the bundled catalog". It never throws. */
export async function fetchMenuConfig(
  options: FetchMenuConfigOptions = {}
): Promise<MenuConfig | null> {
  const runtimeFetch =
    options.fetchImpl ??
    (typeof fetch === "function" ? (fetch as typeof fetch) : undefined);
  if (!runtimeFetch) return null;

  // Tests should never hit the network implicitly; they inject `fetchImpl`.
  if (
    !options.fetchImpl &&
    typeof process !== "undefined" &&
    process.env.NODE_ENV === "test"
  )
    return null;

  const url = options.url ?? MENU_CONFIG_URL;
  if (!url) return null;

  // The snapshot endpoint is opt-in: an explicit `options.url` (tests,
  // embedders) always counts, otherwise `menu_config_enabled=1` must be set.
  if (options.url === undefined && !menuConfigEnabled()) return null;

  const timeoutMs =
    Number.isFinite(options.timeoutMs) && (options.timeoutMs ?? 0) > 0
      ? (options.timeoutMs as number)
      : MENU_CONFIG_TIMEOUT_MS;

  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener("abort", abortFromCaller);
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await runtimeFetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      console.warn(
        `[menu-config] ${url} returned ${response.status}; using bundled catalog.`
      );
      return null;
    }
    const contentType = response.headers?.get?.("content-type") ?? "";
    if (contentType && !/json/i.test(contentType)) {
      console.warn(
        `[menu-config] ${url} is not JSON (${contentType}); using bundled catalog.`
      );
      return null;
    }
    const parsed = parseMenuConfig((await response.json()) as unknown);
    if (!parsed) {
      console.warn(
        `[menu-config] ${url} has an invalid schema; using bundled catalog.`
      );
    }
    return parsed;
  } catch (error) {
    console.warn(
      `[menu-config] ${url} unavailable (${
        (error as Error).message
      }); using bundled catalog.`
    );
    return null;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", abortFromCaller);
  }
}
