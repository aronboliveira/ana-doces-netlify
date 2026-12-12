/** Minimal URL contract for deep-linking a product dialog:
 *   ?&<product-slug>&Op-<variation>
 * The product slug is derived from the real <li> id, never from a hand-made
 * alias, so the URL written when a dialog opens is the same one the menu
 * matcher can resolve on the next load. */

const OP_KEY = "Op-";

export interface MenuParams {
  product?: string;
  variation?: string;
}

/** Same normalization the main-menu item registry uses. */
export function menuItemSlug(id: string): string {
  const productPart = id.split("__")[0] ?? id;
  return productPart
    .replaceAll("®", "")
    .replace("div-", "")
    .replace("-—-conjunto", "")
    .toLowerCase()
    .replaceAll(/[\s,]+/g, "_");
}

/** Reads the two menu keys without assuming their order or the presence of a
 * leading bare key (`?&slug`). Reserved `q` (search) is ignored. */
export function readMenuParams(href: string = location.href): MenuParams {
  const query = href.includes("?") ? href.slice(href.indexOf("?") + 1) : "";
  const params: MenuParams = {};
  for (const [key] of new URLSearchParams(query)) {
    if (!key || key === "q") continue;
    if (key.startsWith(OP_KEY)) params.variation = key.slice(OP_KEY.length);
    else params.product = key;
  }
  return params;
}

/** Builds a URL with the product/variation keys, preserving `q` and hash. */
export function menuUrl(
  product: string,
  variation?: string,
  href: string = location.href
): string {
  const withoutHash = href.split("#")[0] ?? href;
  const hash = href.includes("#") ? href.slice(href.indexOf("#")) : "";
  const base = withoutHash.includes("?")
    ? withoutHash.slice(0, withoutHash.indexOf("?"))
    : withoutHash;
  const query = withoutHash.includes("?")
    ? withoutHash.slice(withoutHash.indexOf("?") + 1)
    : "";
  const search = new URLSearchParams(query).get("q");
  const parts: string[] = search ? [`q=${encodeURIComponent(search)}`] : [""];
  parts.push(encodeURIComponent(product));
  if (variation) parts.push(`${OP_KEY}${encodeURIComponent(variation)}`);
  return `${base}?${parts.join("&")}${hash}`;
}

/** Drops only the menu keys, leaving search and hash untouched. */
export function clearMenuUrl(href: string = location.href): string {
  const withoutHash = href.split("#")[0] ?? href;
  const hash = href.includes("#") ? href.slice(href.indexOf("#")) : "";
  const base = withoutHash.includes("?")
    ? withoutHash.slice(0, withoutHash.indexOf("?"))
    : withoutHash;
  const query = withoutHash.includes("?")
    ? withoutHash.slice(withoutHash.indexOf("?") + 1)
    : "";
  const current = readMenuParams(withoutHash);
  const parts: string[] = [];
  for (const [key, value] of new URLSearchParams(query)) {
    if (!key || key === current.product || key.startsWith(OP_KEY)) continue;
    parts.push(value ? `${key}=${encodeURIComponent(value)}` : key);
  }
  return parts.length ? `${base}?${parts.join("&")}${hash}` : `${base}${hash}`;
}
