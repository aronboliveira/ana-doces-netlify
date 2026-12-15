# Menu config contract (receiver side)

The public menu can be edited at runtime by a separate admin/sender app. The
public app fetches **one immutable JSON snapshot** at boot and applies it as an
**overlay** over the bundled catalog. If anything about the fetch or the payload
is wrong, the bundled catalog is used unchanged. There is no websocket, no
polling and no imperative signal.

## Endpoint

The snapshot probe is **opt-in**. With `menu_config_enabled=0` (the default
shipped in `.env`) the app makes **no request** and logs nothing — that is the
expected production state until the admin app exists. Set the flag to `1`
(and a real URL) to turn the overlay on.

| Setting        | Source                             | Default            |
| -------------- | ---------------------------------- | ------------------ |
| Enabled        | `.env` → `menu_config_enabled`      | `0` (off)          |
| URL            | `.env` → `menu_config_url`          | `/api/menu-config` |
| Timeout (ms)   | `.env` → `menu_config_timeout_ms`   | `3000`             |

All three values are injected by `vite.config.mts` (like `maintenance_mode`).
Point the URL at a Netlify function, a Cloudflare R2 object or any other static
URL — no code change is needed. Locally, put `menu_config_enabled=1` in
`.env.local` (gitignored) or export it; the Playwright suite sets it for its own
dev server, so the overlay tests keep running with the flag off elsewhere.

When the flag is on (or when a caller passes an explicit URL programmatically,
as the unit tests do), the request is a plain `GET` with
`Accept: application/json` and `no-store`. A response is accepted only when it
is `2xx`, JSON, and passes the schema validation in `src/config/menuConfig.ts`.

## Snapshot shape

```json
{
  "version": 1,
  "products": {
    "cookie-recheado": {
      "unavailable": true,
      "unavailableText": "Indisponível no momento",
      "imageOverride": "regular-cookie.webp",
      "priceOverrides": {
        "Frutas Vermelhas": "50,00",
        "Pêssego": { "pequeno": "46,00", "médio": "48,00", "grande": "52,00" },
        "Bolo de Churros com Cobertura de Mousse de Doce de Leite": {
          "grande": "80,00"
        }
      }
    }
  }
}
```

### Top level

- `version` — must be `1`. Any other value is rejected (bundled catalog wins).
- `products` — object keyed by product. An empty object is valid.

### Product keys

Keys are matched with `menuProductKey()`: accent marks, `®`, case, spaces and
punctuation are ignored, so all of these are equivalent:

- `Cookie Recheado`
- `cookie recheado`
- `cookie-recheado`

Malformed product entries are ignored individually; they do not invalidate the
rest of the snapshot.

### Per-product fields

| Field             | Type      | Effect                                                        |
| ----------------- | --------- | ------------------------------------------------------------- |
| `unavailable`     | boolean   | Shows the availability badge and dims the image.              |
| `unavailableText` | string    | Badge text. Defaults to `"Indisponível no momento"`. Max 120 chars. |
| `imageOverride`   | string    | Filename under `/img/` (e.g. `"brownie_generic.webp"`). No URLs, directories or `..`. |
| `price`           | string    | Flat card price for a product **without options** (e.g. mini jars/bags). Ignored when the product has options. |
| `priceOverrides`  | object    | Option price overlay. See below.                              |

Absent fields keep the bundled value. To undo an override, remove it from the
snapshot and publish a new version.

### Price overrides

The object is keyed by the **option label** shown in the dialog, or by its
**flavor** (the part after a legacy size prefix, when present). The label wins
when both match. Most labels now have no size prefix — the radio communicates
the size — so flavor and label are usually the same key.

- `"Banana": "55,00"` — flat price applied to every size of that option. The
  dialog and the card both show the flat value (no `+5%/+10%` derivation).
- `"Pêssego": { "pequeno": "46,00", "médio": "48,00", "grande": "52,00" }` —
  absolute per-size prices. A missing size falls back to the bundled table.
- `"Bolo de Churros …": { "grande": "80,00" }` — changes only that size of an
  unprefixed option. Prefixed rows still accept the old
  `"Grande — Bolo de Ferrero Rocher®": "300,00"` form.

A flavor with an intentionally unsold size (the small festivo Red Velvet) has
no price for that size and its row is hidden with disabled buttons while the
corresponding radio is selected, so sending an override for that size won't
make it appear.

Price values are plain amounts: `"50,00"`, `"50.00"` or `"R$ 50,00"` are all
accepted and canonicalized. Negative, non-numeric or excessively long values
are rejected.

The card range is recomputed from the overlaid option prices, so the card and
the dialog always agree. `price` is the exception for option-less products:
they have no option key to target, so the flat value drives the card and the
single synthetic dialog row. Do not combine `price` with `priceOverrides` on
the same product. The frozen `PRICE_TABLE` and `ASSET_PATHS` records are never
mutated.

## Failure and fallback

`fetchMenuConfig()` never throws. It resolves to `null` on:

- `fetch` unavailable;
- network error or timeout (`AbortController`);
- non-2xx status;
- a non-JSON content type (this is what the SPA fallback returns);
- invalid JSON or an invalid schema.

`null` means the Redux `systemConfig.menuConfig` stays empty and the bundled
`ANA_DOCES_CATALOG` is used. The public menu therefore never depends on the
admin backend being online.

## Publishing options

1. **Netlify Blobs + read function** — the sender writes the snapshot to a Blob;
   the public app reads it through a same-origin `/api/menu-config` function.
   Add a `[[redirects]]` entry for the function path **before** the SPA
   catch-all in `netlify.toml`.
2. **Cloudflare R2** — publish the snapshot as a public object and set
   `menu_config_url` to its URL. No function on the read path.
3. **Static snapshot** — commit a JSON file under `public/` and point
   `menu_config_url` at it. Useful for tests, but requires a deploy to change.

The sender app owns the source of truth (MongoDB preferred) and should publish
immutable, versioned snapshots (e.g. `menu-config-v7.json`) so a rollback is
just pointing back at the previous object.

## Tests

- `src/tests/config/menuConfig.spec.ts` — validation, keys, image allowlist,
  fetch success/failure/timeout and the opt-in gate (no request and no console
  warning while `menu_config_enabled` is off).
- `src/tests/data/productCatalog.spec.ts` — availability, image and price
  overlays on the built products/card ranges.
- `src/tests/data/priceTable.spec.ts` — overlay precedence in `priceFor`,
  `maxPriceFor` and `applyTablePrices`.
