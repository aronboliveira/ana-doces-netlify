# Agent Reference — Ana Doces Digital Menu

> Canonical design spec: [`design-spec.xml`](./design-spec.xml)
> Handoff (2026-08-16): [`.tmp/claude/handoff-20260816.md`](./.tmp/claude/handoff-20260816.md)
> Mechanics (YAML): [`.tmp/claude/mechanics.yaml`](./.tmp/claude/mechanics.yaml)
> Previous session: [`.tmp/claude/menu-refactor-agent/20260815/context.txt`](./.tmp/claude/menu-refactor-agent/20260815/context.txt)

## Quick Facts

| Field   | Value                                                                                       |
| ------- | ------------------------------------------------------------------------------------------- |
| Project | Ana Doces — Interactive Digital Menu                                                        |
| Stack   | React 19, TypeScript 5.9, Vite 8, react-router-dom 7                                        |
| Test    | Jest 30 (babel-jest com Babel 7), @testing-library/react 16, @testing-library/user-event 14 |
| State   | Redux Toolkit + react-redux (`systemConfig`, `app`, `roots` slices)                         |
| Lint    | ESLint 9 (flat config), typescript-eslint 8                                                 |
| Node    | 26.15.0 LTS (`.nvmrc`, Netlify, Docker, CI, `package.json` engines)                          |
| Deploy  | Netlify (`dist/` output)                                                                    |
| License | GNU/GPL v3                                                                                  |
| Author  | Aron Barbosa de Oliveira                                                                    |

## Commands

```bash
npm run dev      # Vite dev server (localhost:5173)
npm run build    # tsc --noEmit && vite build
npm test         # Jest (no watch by default)
npm run test:e2e # Playwright core-flow tests (starts its own Vite server, port 5174)
                 # E2E_PORT=5175 npm run test:e2e if another app owns 5174;
                 # --bypass-lock is already passed so your dev server can stay up.
npm run lint     # ESLint flat config
npm audit --audit-level=moderate  # Dependency vulnerability gate (0 expected)
```

## Architecture

Single-page React app — no backend, no monorepo, no layers.

### Folder Structure

```
src/
├── routing/          # AppProvider (router) → AnaDocesApp → Home
├── productsMain/     # ProductsProvider + ProductGrid (Compound Pattern)
├── productOptions/   # ProductOptionsDlg (general-purpose options modal)
├── modals/           # InfosModal, MaintenanceModal
├── interactives/     # Header, SearchBar, MaintenanceBar
├── callers/          # DirectCaller (WhatsApp link logic)
├── declarations/     # types.d.ts, interfaces.d.ts, classes.tsx
├── hooks/            # useMaintenanceMode (custom hooks)
├── config/           # Redux store, typed hooks, maintenance_mode, assetPaths
├── data/             # Typed live catalog + price ranges
├── .deprecated/      # LOCAL-ONLY archive (gitignored) — never import it from src/ or tests
├── handlersCmn.tsx   # Shared handlers (~3k lines, caution: automock-unfriendly)
├── styles/
│   ├── abstracts/    # _variables, _mixins, _functions, _placeholders
│   ├── style.scss    # App-specific theme
│   ├── gStyle.scss   # Global utilities
│   ├── fonts.scss    # Font utilities
│   ├── styleFix.scss # Responsive fixes
│   └── *.module.scss # All 10 BEM CSS Modules (formerly beside components)
├── tests/            # Jest specs, mirrors src/ structure
└── index.tsx         # Entry point, global SCSS imports
```

### Key Patterns

#### Compound Pattern (`ProductGrid` + `ProductOptionsDlg`)

`ProductGrid` (`src/productsMain/ProductGrid.tsx`) renders exactly one `<li ref={refLi}>`
per product, and — only while its local `shouldShowOptions` state is true — a lazy-loaded
`ProductOptionsDlg` **as a JSX sibling of that `<li>`**, inside the same `<ErrorBoundary>`,
never nested inside it:

```jsx
<ErrorBoundary ...>
  <li ref={refLi} id={productId} onClick={...} onKeyDown={...}>...</li>
  {shouldShowOptions && (
    <Suspense fallback={null}>
      <ProductOptionsDlg ... />
    </Suspense>
  )}
</ErrorBoundary>
```

This sibling placement is **load-bearing**, not stylistic: `ProductOptionGrid`
(`src/productOptions/ProductOptionGrid.tsx:55`) — rendered inside `ProductOptionsDlg`'s
dialog — has to relate each option row back to its _product_, and it does so purely by
DOM adjacency, not by prop-drilling an id:

```ts
let productLi = mainRef.current.closest("dialog")?.previousElementSibling;
if (!(productLi instanceof HTMLLIElement))
  productLi = document.querySelector(`[id*="${...}"]`); // id-substring fallback
```

If `ProductOptionsDlg` were ever rendered _inside_ the `<li>` instead of next to it,
`closest("dialog")?.previousElementSibling` would resolve to the wrong element (or
`null`), silently breaking option-price/name derivation that reads the product's price
and name off `productLi`. The id-substring `querySelector` fallback exists for exactly
this fragility — but it's a fallback, not a replacement; keep the sibling structure.

#### Query-param modal dispatch

`ProductsProvider` (`src/productsMain/ProductsProvider.tsx`) never renders modal content
from the URL directly. Instead, once the menu has mounted, it finds the real `<li>` that
matches the URL and **calls `.click()` on it**, reusing `ProductGrid`'s own `onClick`
handler (and therefore the Compound Pattern above) instead of duplicating render logic
for a "deep-linked" product:

- URL format: `?&<slug>` selects a product (e.g. `?&brownie-recheado`); an optional
  `&Op-<variation>` key selects the picked size/sub-option. Both keys are parsed and
  written by `src/config/menuParams.ts`.
- Product slugs are derived from the real `<li>` id (`div-<name>__<id>`) with
  `menuItemSlug()` (strip `div-`/`®`/`-—-conjunto`, lowercase). The dialog writes the
  same slug when it opens, so a written URL always resolves on the next load.
- When a match is found: `matchedItem.scrollIntoView()`, then `matchedItem.click()` —
  this is the _only_ code path that opens a query-param-driven modal; there's no
  separate "render this product's dialog because the URL says so" branch anywhere else.
  The dispatcher skips if a dialog is already open, so it can't toggle one shut.
- No match: logs a warning and removes only the menu keys via `clearMenuUrl()`, so a
  stale/invalid slug doesn't leave the page stuck on a dead link.

#### Mount detection

Because `renderProducts` is async-ish from the DOM's perspective (React renders, then the
browser paints, then refs settle), `ProductsProvider`'s query-param dispatch effect can't
just run on mount — the `<menu>`'s `<li>`s may not exist yet. It uses two guards:

1. `app.mainItems` in Redux is populated by querying `document.querySelector("menu")`
   and mapping every `<li>` to a normalized id. The dispatcher reads it with
   `store.getState()` inside the timeout — the effect's `[]` closure would otherwise
   see the first render's empty array.
2. A flat `setTimeout(..., 1000)` settle delay before attempting the click-dispatch match,
   giving the product list time to finish mounting after the initial render pass.

This is intentionally an informal, timing-based mechanism (not a `MutationObserver` or a
ref-count), so if deep-linking flakes intermittently, check this timeout first before
assuming the matching regex logic is at fault.

#### Modals

`<dialog>` element, `showModal()`, Escape-key handling, `adjustIdentifiers`/`syncAriaStates`
from `handlersCmn`.

## CSS Migration Plan

**Status: COMPLETE — SCSS files + 8 BEM CSS Modules in place.**

### SCSS Structure

```
src/styles/
├── abstracts/
│   ├── _variables.scss    # Color palette, typography, spacing, breakpoints
│   ├── _mixins.scss       # Flex, grid, scrollbar, accordion, modal, responsive
│   ├── _functions.scss    # Color manipulation, spacing generators
│   └── _placeholders.scss # Reusable selectors for toggle/isolate patterns
├── style.scss             # App-specific theme (replaces style.css)
├── gStyle.scss            # Global utilities (replaces gStyle.css)
├── fonts.scss             # Font utilities (replaces fonts.css)
└── styleFix.scss          # Responsive fixes (replaces styleFix.css)
```

### CSS Modules (component-scoped)

For components that are mounted/unmounted frequently. Every stylesheet — global
and module — lives in `src/styles/`; components import them from there
(e.g. `import styles from "../styles/Header.module.scss"`).

| Component               | Module File                     |
| ----------------------- | ------------------------------- |
| `Header.tsx`            | `Header.module.scss`            |
| `ProductOptionsDlg.tsx` | `ProductOptionsDlg.module.scss` |
| `ProductOptionGrid.tsx` | `ProductOptionGrid.module.scss` |
| `InfosModal.tsx`        | `InfosModal.module.scss`        |
| `MaintenanceModal.tsx`  | `MaintenanceModal.module.scss`  |
| `SearchBar.tsx`         | `SearchBar.module.scss`         |
| `MaintenanceBar.tsx`    | `MaintenanceBar.module.scss`    |
| `ProductGrid.tsx`       | `ProductGrid.module.scss`       |
| `OrderRow.tsx`          | `OrderRow.module.scss`          |
| `SuboptionsCont.tsx`    | `SuboptionsCont.module.scss`    |

### Breakpoint Tokens

Consolidated from all CSS files — use these in `_variables.scss`:

| Token            | Value    | Usage         |
| ---------------- | -------- | ------------- |
| `$bp-mobile-sm`  | `460px`  | Small mobile  |
| `$bp-mobile`     | `600px`  | Mobile        |
| `$bp-tablet`     | `750px`  | Tablet        |
| `$bp-desktop-sm` | `900px`  | Small desktop |
| `$bp-desktop`    | `1020px` | Desktop       |
| `$bp-desktop-lg` | `1250px` | Large desktop |
| `$bp-wide`       | `1420px` | Wide screens  |

### Pointer Query

```scss
@mixin coarse-pointer {
  @media (pointer: coarse) {
    @content;
  }
}
```

Use for touch-target sizing adjustments for elderly users on mobile.

## Accessibility

- **Audience**: Large elderly user base — generous tap areas, large fonts, high contrast.
- **Font minimum**: 1rem (16px) body text.
- **Touch target**: Minimum 44x44px.
- **Focus**: Always-visible gold focus ring (`2px outline`).
- **Contrast**: WCAG AA 4.5:1 on dark backgrounds (cream `#e8d5b5` on chocolate `#1a0e0a` = ~12:1).
- **Reduced motion**: Respect `prefers-reduced-motion`.
- **ARIA patterns**: accordion (`aria-expanded`, `aria-controls`), modal (`role=dialog`, `aria-modal=true`), nav landmarks.

## Menu Config Overlays (admin receiver)

The public menu accepts an editorial snapshot from a future separate admin app.
The contract lives in [`docs/menu-config.md`](./docs/menu-config.md); the code is
`src/config/menuConfig.ts`.

- **One fetch, immutable overlay**: `fetchMenuConfig()` runs once from
  `AnaDocesApp`, times out via `AbortController`, and resolves `null` on any
  failure. `null` leaves the bundled `ANA_DOCES_CATALOG` untouched.
- **Opt-in probe**: `menu_config_enabled=0|1` (default `0`) gates the whole
  fetch. With `0` the menu makes no request and logs nothing; set it to `1`
  (plus a real URL) once the sender app exists. Unit tests toggle it at call
  time; the Playwright dev server sets it in `playwright.config.ts`.
- **Endpoint is env-driven**: `menu_config_url` / `menu_config_timeout_ms` in the
  root `.env`, injected by `vite.config.mts` (same bare `process.env` pattern as
  `maintenance_mode`). Default `/api/menu-config`, 3000 ms.
- **Schema v1**: `{ version: 1, products: { <key>: { unavailable,
  unavailableText, price, imageOverride, priceOverrides } } }`. `version !== 1`
  is rejected; malformed entries are skipped. `price` is a flat card price for
  option-less products; option prices use `priceOverrides`.
- **Product keys** are normalized (`menuProductKey`): accents, `®`, case and
  punctuation are ignored. Option price overrides match the full option label
  first, then the flavor. A string override is flat across sizes; a
  `{ pequeno, médio, grande }` record is absolute per size.
- **Overlay, never mutation**: `buildMenuProducts(catalog, config)`,
  `priceFor(..., config)`, `maxPriceFor(..., config)` and
  `applyTablePrices(..., config)` read the overlay. `PRICE_TABLE` /
  `ASSET_PATHS` stay frozen.
- **State**: `systemConfig.menuConfig` + `menuConfigStatus`; `ProductGrid`
  already renders the availability badge (`unavailableText` overrides the
  default text) and the dimmed image.
- **Images**: `imageOverride` is a filename-only under `/img/`
  (`webp/png/jpg/avif`), with no directories, traversal or external URLs.

## SEO

- Lighthouse target: **90+**
- JSON-LD: `@graph` in `index.html` with `Organization`, `Bakery`, `WebSite`, `WebPage`, `ImageObject` and `Menu` nodes, cross-linked by `@id` and all under `https://anadoces-menu.netlify.app/`; validated by `src/tests/seo/jsonLd.spec.ts`
- Meta: title, description, author/application-name, OG tags (`og:locale`, `og:url`, `og:image` + `secure_url`/dimensions/alt, `og:see_also`), Twitter card + image alt, canonical + `hreflang` (`pt-BR`/`x-default`), `robots` with `max-image-preview:large`, `theme-color: #1a0e0a` — all social/canonical URLs on `https://anadoces-menu.netlify.app/`
- Semantic HTML: `header[role=banner]`, `main[role=main]`
- Crawl files: `public/robots.txt` (allow all + sitemap pointer) and
  `public/sitemap.xml` (single canonical URL). Without them Netlify's
  `/* -> /index.html 200` rewrite answers `/robots.txt` and `/sitemap.xml`
  with the SPA shell as `200 text/html`; guarded by the `SEO crawl files`
  tests in `src/tests/seo/jsonLd.spec.ts`.

## Current Work

- **CSS → SCSS migration**: COMPLETE — global files + 8 BEM CSS Modules.
- **React 19 optimizations**: COMPLETE — useDeferredValue, memo, React.lazy.
- **Accessibility audit**: COMPLETE — critical + important fixes applied.
- **SEO**: COMPLETE — meta tags, JSON-LD, semantic HTML.
- **Task B (Maintenance)**: COMPLETE — useMaintenanceMode hook, MaintenanceModal, MaintenanceBar.
- **Test suites**: ALL 47 suites passing (260/260 tests) after Claude agent's fixes.
- **Dependency hygiene (2026-11-29)**: `npm audit` clean (0 vulnerabilities) via scoped `glob`/`minimatch` overrides; Babel aligned to 7.x for Jest 30 compatibility. Refreshed (2026-12-08) with a non-breaking `npm audit fix`: `cross-spawn` 7.1.2, `minimatch` 11.0.11, `react-router(-dom)` 7.18.7, `ws` 8.23.1 (and `set-cookie-parser` 2.7.3); only `package-lock.json` changed, all gates re-verified. Refreshed again (2026-12-15) after the `semver` ReDoS advisory GHSA-rfgr-cjwv-66j6 turned the CI Audit job red: `npm audit fix` moved transitive `semver` to 6.3.2 / 7.8.6, lockfile only, 0 vulnerabilities.
- **Maintenance feature flag (2026-11-29)**: `maintenance_mode=0|1` in root `.env` (currently `0`); read by `src/config/maintenance.ts`, stored in Redux `systemConfig.maintenanceMode`, and enforced by self-gating renders in `MaintenanceModal`/`MaintenanceBar`.
- **Global state lifted to Redux (2026-11-29)**: former module globals in `src/index.tsx` (`mainItems`, `pathInfo`, root handles) and the `AppContext` roots registry now live in the `app` and `roots` slices; `basePath` stays a static config constant. `AppProvider` and `ProductsProvider` self-wrap with `<Provider>` because they are mounted into separate React roots.
- **React 19 pass (2026-11-29)**: context value memoized; `MaintenanceBar` lazy-loaded; `SearchBar` uses `useTransition` with an opaque pending spinner and is memoized; `ProductsProvider` memoizes `subOptionsGroup` and the rendered list so `memo(ProductGrid)` works; `ProductOptionGrid` gets a stable `root` element; static `ErrorBoundary` fallbacks are module-scope components; static info sections are memoized. Playwright suites added (`e2e/core.spec.ts`, `e2e/suboptions.spec.ts` — radio toggles and order total), pinned to port 5174 because 5173 may host another app.
- **Single catalog source (2026-11-29)**: Playwright confirmed `AnaDocesApp`'s catalog is the one rendered, so its data moved to `src/data/productCatalog.ts` as a `ProductCatalog`-typed constant consumed via `useMemo`. The redundant `index.tsx` fallback catalog/boot branch and `HomeFallback` were removed. `priceRange()` derives a card's min–max from fully priced sub-items at render time; partially priced items keep their seed range. Optional footnotes render as `<small><i>…</i></small>`. Retired products (and retired sub-options via `DEPRECATED_SUBOPTIONS`) live in `.deprecated/deprecatedProducts.ts` — never delete them from source. Social/OG cards use the Brownie Recheado image.
- **Pricing update (2026-12-02)**: Bolo caseiro ou afetivo variations gained +5 (Banana/Café treated as 0 → R$ 5, Maçã Fit +10 → R$ 10; Red Velvet is now a single option at R$ 80,00, R$ 88,00 with the Grande size); Bolo de Festa flavors were split into Pequeno/Médio/Grande options with the supplied prices; new `Bolo de Ferrero Rocher®` (150/200/250).
- **DEC-2026-NEW-PRICES audit (2026-12-06)**: live values match the documented increments and size variants; `Grande — Brigadeiro com Morango` was added at `R$ 90,00` to complete the doc. The frozen v1 record in `.deprecated/originalCatalog.ts` remains unchanged.
- **PATCH-2 cakes (2026-12-08)**: added `Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)` (45/70/85) and `Bolo de Churros com Cobertura de Mousse de Doce de Leite` (40/55/70) from `.tmp/DEC-2026-NEW-PRICES-PATCH-2.md` as **options of `Bolos caseiros e afetivos`** (YAML nests them under `bolo_caseiro_afetivo`), using explicit `Pequeno — …`/`Médio — …`/`Grande — …` rows like the Ferrero flavor. `priceRange()` no longer uplifts explicit size rows, so the parent card stays `40,00 – 88,00` and mirrors the dialog. The brief standalone-product modeling was archived in `.deprecated/deprecatedProducts.ts`. Covered by unit assertions and a Playwright test in `e2e/suboptions.spec.ts`.
- **PATCH-3 prices (2026-12-09)**: applied `.tmp/DEC-2026-NEW-PRICES-PATCH-3.md`. Cake flavors now use absolute per-size prices from `src/data/cakeSizePrices.ts`, a single map read by both `priceRange()` and `PRICE_TABLE`, so the card and dialog cannot drift (e.g. Banana 35/45/55, Café 50/65/80, Maçã Fit 50/60/70). `Limão Fit` was retired to `DEPRECATED_SUBOPTIONS`, and coverage notes were appended to Cenoura, Chocolate, Coco and Formigueiro. Mini prices: cookies jar `39,90`; brownies jar `42,00` and bag `28,00`; geleias card `35,00 – 40,00`. The patch's first `chocolate` block quoted Cenoura's exact description in its NOTE (a key typo), so it was applied to Cenoura; the second `chocolate` block updated Chocolate. Partial admin size records now fall back to these bundled values instead of dropping the unsupplied sizes from the card.
- **TEXT PATCH-4 (2026-12-09)**: applied `.tmp/DEC-2026-NEW-TEXT-PATCH-4.md`. The six Churros/Nozes cake rows in `Bolos caseiros e afetivos` no longer carry `Pequeno/Médio/Grande — ` prefixes: the size now lives in `ProductOption.size` metadata, is emitted as `data-size` on the dialog row, and `optionSize()` resolves it before the legacy name prefix. `applySizeFilter()`, `PRICE_TABLE`, `priceRange()` and the overlay helpers all read that metadata, so radio filtering, exact prices and card ranges still work with plain labels. Both cakes got their new descriptive text, and each mini-cookie product now has only `Baunilha com Gotas de Chocolate` and `Chocolatudo` (the Red Velvet option was archived in `DEPRECATED_SUBOPTIONS`).
- **PRICES/TEXT PATCH-5.1 (2026-12-11)**: rebased onto PATCH-5.2 (`eb48ccd`) and merged into `main`. Caseiro Red Velvet now 60/70/80; festivos carry fixed records for Branco com Chantili e Morango (100/140/180), Brigadeiro com Morango (110/150/190), Chocolate com Brigadeiro e Kit Kat® (150/200/250), `Ferrero Rocher®` (renamed from `Bolo de Ferrero Rocher®`, 150/200/250), Chocolate com Doce de Leite… (160/210/260) and Red Velvet (médio 100, grande 140 — the small size is hidden with its buttons disabled through a `useReducer` in `ProductOptionsDlg`). Size prefixes were removed from these festivo rows; size lives in `ProductOption.size`/`data-size` like PATCH-4. Generic size derivation changed from +5%/+10% to **+40%/+80%** relative to pequeno in both `priceRange()` and `PRICE_TABLE`. Added `Cookie sem recheio` (Brown Butter 12,00) and Dubai/Limão Siciliano/Churros (14,00) to Cookie Recheado; retired labels are asserted absent from the live menu (the `.deprecated/` archive is gitignored, not imported by tests). The supplied cookie image was converted to `.webp` (original in gitignored `.tmp/deprecated_images/`). Card ranges: caseiro `35,00 – 85,00`, festivos `100,00 – 260,00`.
- **Modal scroll fix (2026-12-09)**: a top-layer `<dialog>` whose winning `position` is anything but `fixed` computes to `absolute`, so `showModal()`/`focus()` scrolled the page to the dialog's flow position near the top. `dialog.modal-content` in `src/styles/style.scss` now sets `position: fixed; inset-block: 0; margin-block: auto` (outranking the generic `.modal-content { position: relative }`), and the bare `dialog` rule no longer uses `absolute` — the modal opens centered in the current viewport without moving the scroll. Covered by a Playwright regression test in `e2e/core.spec.ts`.
- **PRICES/TEXT PATCH-5.2 (2026-12-11)**: the options dialog's close button is now a compact 2.25rem X pinned 0.25rem from the dialog's top-right corner, recolored with `$gold-light` (the lighter palette token used by other vector icons) instead of Bootstrap's black glyph. Deep links were completely broken: the dialog wrote hand-made aliases (`bolo-caseiro` for `Bolos caseiros e afetivos`) that didn't match the `<li>` slugs, and `ProductsProvider`'s 1s dispatcher read the stale `mainItems` from its `[]` closure. `src/config/menuParams.ts` now owns the two minimal keys (`?&<slug>&Op-<variation>`), derives every slug from the real `<li>` id via `menuItemSlug()`, parses with `URLSearchParams`, and clears only those keys; `applySubOptParam` matches radio values literally instead of with a regex; `AnaDocesApp` no longer clears a pending deep link; the dispatcher reads live Redux state and skips when a dialog is already open. Covered by new helper unit tests and two Playwright tests (`e2e/core.spec.ts`).
- **Archive decoupling + a11y (2026-12-11)**: `chore: clear .deprecated` untracked the archive but left two suites importing it (`productCatalog.spec.ts`, `originalCatalog.spec.ts`) — fine locally where the files lingered, fatal on a fresh CI clone. The specs no longer reference `.deprecated/` (retired items are asserted absent from the live menu) and `originalCatalog.spec.ts` was removed with its subject. Also bumped the PATCH-5.2 close X from 2.25rem (36px) to **2.75rem (44px)** to respect the minimum touch target; the glyph still renders at 1rem.
- **Domain migration + SEO graph (2026-12-15)**: site canonical domain is now `https://anadoces-menu.netlify.app/`. Updated `index.html` (og:url, canonical, social images, OG preload script), `ASSET_ROOTS.site`, README live link and the design-spec canonical requirement. Replaced the bare `Bakery` JSON-LD with a cross-linked `@graph` (Organization, Bakery, WebSite, WebPage, ImageObject, Menu) carrying real telephone/address/Instagram data and menu sections that match the live catalog; corrected OG image metadata to the actual 859×1195 WebP. `src/tests/seo/jsonLd.spec.ts` guards the graph, domain consistency and asset existence.
- **Mobile UX pass (2026-12-13)**: added the non-prefixed `mobile-web-app-capable` meta alongside the deprecated Apple one; `.header__instagram` (the `<span>` sibling of `a.skip-to-content`) now gets `transform: translateY(27.5%)` **only** inside `@include bp($bp-mobile-sm)` (460px). `ProductGrid`'s `<li>` handles quick right-to-left touch flicks on ≤600px screens and opens the options dialog like a tap (`touch-action: pan-y` keeps vertical scrolling; the synthetic click is swallowed so it can't toggle the dialog shut). Added `TouchHint` (`src/interactives/TouchHint.tsx` + `TouchHint.module.scss`): a bottom-left speech balloon with the exact pt-BR copy, cream text on a `$gold-light`→`$chocolate-mid` gradient, `balloon-grow`/`balloon-shrink` keyframes, `font-size: calc(var(--tips-font) * 1.25)` sharing `--tips-font` with `.tips`, auto-shrinking after 5s or on click/touch. Covered by Jest component/hook tests and a new `e2e/mobile.spec.ts` (swipe, header transform, hint lifecycle) plus a desktop no-transform assertion in `e2e/core.spec.ts`.
- **Domain + official WhatsApp (2026-12-15)**: the site moved to `anadoces-menu.netlify.app`; `TELEMETRY_ORIGIN` (`src/telemetry/contract.ts`), `ASSET_PATHS.site`, the canonical/OG/JSON-LD tags in `index.html`, `README.md` and the docs were updated together — **if the domain changes again and `TELEMETRY_ORIGIN` does not follow, `telemetryBrowserEnabled` silently turns telemetry off in production**. The previous WhatsApp button used the third-party `whatsa.me` shortener, which was discontinued; all entry points now build official `wa.me/<number>?text=` click-to-chat links (FAQ 5913398998672934) through `whatsappLink()`, with `encodeURIComponent` instead of the old space-replacement hack. `targets.whatsapp` in the report is the click/tap counter, and contact clicks flush immediately so a closed tab cannot lose them. `DirectCaller`'s inner anchor now stops propagation, which also fixed the anchor+button handlers opening the same chat twice. Preset WhatsApp text is deliberately **emoji-free**: a live request showed `wa.me` rewriting emoji in `text` to U+FFFD before redirecting, while accents, newlines and `*bold*` survive — keep it that way. Covered by `contactLinks.spec.ts`, `contact-links-layout.spec.ts`, `actions.spec.ts`, a `DirectCaller` counting test and `e2e/contact.spec.ts` (official href, single stubbed popup, infos-modal contact).
- **Opt-in telemetry (2026-12-15)**: implemented behind `telemetry_enabled=0|1` (production-only build context + canonical browser origin; the same variable must be production-scoped for Functions). The accessible anonymous-data strip persists four category choices (`visits`, `interactions`, `scroll`, `modals`) and offers a native dialog with toggle switches and a derived master switch; `Privacidade` remains available for revocation. A per-tab `sessionStorage` UUID is created only after consent (treated as pseudonymous in technical/LGPD docs), while the collector is lazy-loaded and shared across React roots. Batches use 30 s/20 events/8 KiB, idempotent UUID keys and lifecycle flush; semantic instrumentation covers products, debounced searches without terms, contacts, copy, scroll milestones and modal dwell. Ingestion is an Edge Function (`/api/telemetry`) with strict validation and `onlyIfNew` Blob writes; an authenticated Serverless report returns aggregates only, and a daily scheduled Function retains 30 UTC days. Runtime setup and the Legacy Free runbook live in `docs/telemetry.md`. Sources live in `netlify/functions-src` and `netlify/edge-functions-src`; `scripts/prepare-telemetry-functions.mjs` (run by `npm run build` and `predev`) copies them plus `netlify/lib` into gitignored `.netlify/telemetry-*` directories **only** when the flag is enabled for the current context, which `netlify.toml` points at. A disabled build therefore publishes no telemetry endpoint at all and stale clients get the explicit 404 from `public/404.html` instead of SPA HTML. Edge-local imports need explicit `.ts` extensions, functions are typechecked by `tsconfig.netlify.json` (`npm run typecheck:netlify`, also inside `npm run build`), and `.netlify/` is ESLint-ignored. Netlify Dev spike confirmed duplicate POSTs produce one Blob/report visit, and the disabled build served the menu with `/api/telemetry` → 404. `index.html` keeps a pt-BR `<noscript>` card (own `<style>`, because the bundle cannot load without JS) pointing to WhatsApp/Instagram, mirrored by `public/404.html`; `src/tests/telemetry/fallbacks.spec.ts` guards both plus the redirect. No production deployment or push performed.
- **Telemetry live + consent strip (2026-12-15)**: set `telemetry_enabled=1`
  in the Netlify **production** context (builds + functions + runtime) so the
  opt-in strip actually renders and `/api/telemetry` is published; local,
  preview and CI builds stay disabled. `TelemetryConsent` now publishes
  `--consent-strip-h` while open, so `TouchHint` floats above the bar instead
  of behind it. `TouchHint` also lost its `::after` triangle. The strip keeps
  only the anonymity sentence outside a closed `<details>` ("Saiba mais sobre
  privacidade"), so the three choices stay above the fold on a 360px phone.
  `.strip` caps at `max-block-size: 32dvh` and `inline-size: 100vw` (scrolls).
  Polish: `.preferencesDialog` is `height: 21rem` (scrolls); `.masterSwitch`
  gets `padding-left: 8%` on non-mobile views (reset to `$space-sm` at ≤460px);
  the floating `Privacidade` chip is a small 1.25rem × 7rem, 0.75rem chip at
  `opacity: .25` that mounts at opacity 1 via `@starting-style` (3s hold,
  0.5s fade), lights up on hover/focus with `animation: none` to suppress the
  global `button:hover` highlight, and gets `.privacyButtonSettled` after
  3.5s (from React state) so hover-out fades in 0.5s instead of 3s.
  `#btnChame_no_Whatsapp span:has(svg)` uses `padding-top: 6px;
  transform: translateX(6px)`.
- **Blocker-proof icons (2026-12-15)**: the CTA and header glyphs were hidden
  in browsers with a cosmetic filter list because they carried
  `.socialMediaIcon` — a class those lists hide with `display: none !important`.
  Renamed to `brandIcon` (`WpIcon`, `InstIcon`, `#instDivInfoContact`), with unit
  and Playwright guards that inject the blocking rule. Also gave
  `#divBtns button`/`#divCallers button` one `$control-height` (3rem) so the
  icon-bearing CTA matches the copy buttons, replaced the CTA SVG's percentage
  sizing/`scale()` with `$control-icon`, and removed `TouchHint`'s `::after`
  triangle.
- **Icon contrast + silent menu-config (2026-12-15)**: the accordion contact marks were painted with raw brand colors (WhatsApp `#0b7b0b`, GitHub `#000`) on the dark chocolate accordion body — the WhatsApp icon was invisible (~3:1), which is why the CTA looked icon-less in the Infos modal. `.accordion .bi` now uses light brand tints (`#25d366`, `#f779a8`, `#6cb2f0`, `#7c9bff`, `#f0f0f0`). The menu-config probe became opt-in via `menu_config_enabled` so production stops logging `[menu-config] … is not JSON` for an endpoint that does not exist yet; Playwright sets the flag for its own dev server.
- **Telemetry merge + Netlify dependency fix (2026-12-15)**: merged `feat/legacy-free-telemetry` into `main` (`index.html` kept the richer SEO `@graph`; the branch's noscript/404 fallbacks stayed). The first Netlify build failed with exit code 2 because `tsc -p tsconfig.netlify.json` could not resolve `@netlify/edge-functions`: it was a **dev**Dependency and Netlify's production install omits dev deps. Anything imported by `netlify/**/*.ts` must therefore live in `dependencies` (same rule that already keeps `typescript`/`vite` there). Reproduced locally by hiding the package, fixed by moving it, lockfile re-synced.
- **CI action runtimes (2026-12-10)**: bumped `actions/checkout` and `actions/setup-node` to **v5** and `actions/upload-artifact` to **v6** — all declare `node24`, which clears the "Node.js 20 is deprecated" annotations GitHub was emitting on every job. Note that `upload-artifact@v5` still runs on node20, so v6 is the minimum useful bump there. This runtime is only the actions' own plumbing; the project keeps building on Node 26.15.0 from `.nvmrc`.
- **Pre-deploy hardening (2026-12-09)**: added a Playwright regression test proving the same unprefixed cake flavor ordered in two sizes creates two order rows with the correct sum (ids come from `relLi.id` + the size radio text, so duplicate labels don't collide), a unit test for unknown `data-size` metadata falling back to generic rows, and a fifth CI job (`e2e`) that installs Chromium and runs the Playwright suite on every push/PR.
- **Node 26 LTS (2026-12-09)**: runtime moved from 22 to **26.15.0 'Lithium'** (security release). `.nvmrc` pins the exact version, `netlify.toml` sets `NODE_VERSION = "26.15.0"`, CI reads it via `node-version-file: .nvmrc` (single source of truth), and `package.json` declares `engines.node = "^26.15.0"` / `engines.npm = ">=11.21.3"`. The Dockerfile uses `node:26-bookworm` because the `26.15.0-bookworm` tag is not on Docker Hub yet — switch to the pinned tag once published. `@types/node` was already on 26.x. Gates re-run on Node 26.15.0.
- **Original catalog (2026-12-06)**: `.deprecated/originalCatalog.ts` preserves the v1 catalog values as a frozen record (Brownie Simples 8,00, Brownie Recheado 12,00, Bolo Caseiro 35,00–80,00, etc.), without overwriting current intentional adjustments. `originalPriceOf(name)` is available for comparisons.
- **Static vs derived prices (2026-12-07)**: prices explicitly listed in `.tmp/DEC-2026-NEW-PRICES.md` stay fixed; every other option in a size-radio product follows +0%/+5%/+10%. `priceRange()` and `PRICE_TABLE` use the same rule, so main-menu cards mirror dialog prices (verified 71 toggles + 10 cards, 0 mismatches).
- **Default size increments (2026-12-07)**: `+0%/+5%/+10%` (pequeno/médio/grande) is the default; entries marked "same absolute increment as pequeno" in `.tmp/DEC-2026-NEW-PRICES.md` (e.g. Brigadeiro com Morango `90,00 → 94,50 → 99,00`) follow it, while explicitly priced exceptions keep their documented fixed values. Verified via Playwright: 71 checks across all radios, 0 mismatches.
- **Generic size steps (2026-12-07)**: options without explicit size rows derive `pequeno`/`médio`/`grande` from their base price (+0%/+5%/+10%), so every radio toggle changes the displayed value and switching back restores it (e.g. Banana 50 → 52,50 → 55).
- **Nested price table (2026-12-07)**: `src/data/priceTable.ts` holds one recursively frozen `Record` (`product → option → price | size → price`) built from the live catalog. Option rows carry `data-product-name` / `data-option-name`; `applyTablePrices` reads those attrs on each radio change and writes the memoized price. Verified exhaustively in Playwright: 10 products, 4 with size radios, 56 checks, 0 mismatches.
- **Size price updates (2026-12-05)**: `applySizePrices` now updates every displayed price from the memoized Map on each radio change, and generic (non-size-prefixed) options receive the +10% Grande uplift. `Bolos caseiros e afetivos` is the current cake heading; `baseValues` lookups are lowercased and aliased for old names.
- **Size Map (2026-12-05)**: `Bolos festivos` options are driven by a memoized flavor→size→price `Map` from `src/productOptions/sizePrices.ts`; radio events only switch the active size and filter rows (no legacy price rewrites). URL `&Op-` values are decoded, and radio `aria-checked` stays unique.
- **Reachable max (2026-12-05)**: when an options modal opens, `ProductOptionsDlg` derives the maximum reachable price (option prices + 10% Grande variation) and persists it in `app.productMaxPrices`; real radio `change` events can only raise it. `ProductGrid` displays that persisted max. Headed Playwright MCP confirmed Red Velvet Grande `R$ 88,00` and the card `R$ 40,00 – 88,00` with no console errors.
- **Card price rule (2026-12-05)**: `priceRange()` takes the max across all sub-items and applies `grandeMultiplier` (1.1 for Bolo caseiro ou afetivo) so the card shows the largest reachable price (e.g. R$ 40,00 – 88,00), not just declared seed bounds.
- **Image offsets / cake fix (2026-12-03)**: mini cookie/brownie cards carry `imagePosition` (`-0.25rem 0` for frasco, `-0.5rem 0` for saquinho) applied with `object-fit: cover`. `Bolo de Ferrero Rocher®` is now a flavor of `Bolos festivos` (Pequeno/Médio/Grande); the standalone product was deprecated, not deleted.
- **WebP assets (2026-12-08)**: all 34 raster images in `public/img/` were converted with ImageMagick `convert` to `.webp`; originals live in gitignored `.tmp/deprecated_images/`. `ASSET_PATHS` and `index.html` point to `.webp`. Cookie Recheado now uses the supplied `regular-cookie.webp` with `imagePosition: "-12px 0"` (rendered as `object-position`); the former `cookie_generic.webp` was retired to `.tmp/deprecated_images/`.
- **Mini partition (2026-12-02)**: `Mini Cookies`/`Mini Brownies` now come in `(Frasco Personalizado)` and `(Saquinho)` variants (4 products) using `cookie-bag.webp`, `cookie-jar.webp`, `brownie-bag.webp`, `brownie-jar.webp`; the two former mini products were deprecated, not deleted.
- **Catalog polish (2026-11-30)**: `ProductSeed` has an optional `sortKey` so the brownie tray sits with the other brownies; a second delivery/production tip row sits under the logo; each `ProductGrid` keeps a local `isUnavailable` state (synced from the optional prop) that shows a top-right "Indisponível no momento" badge and dims its image — inert until a future source of truth drives it.
- **Menu config receiver (2026-12-09)**: added the v1 editorial snapshot contract (`src/config/menuConfig.ts`), the `systemConfig.menuConfig` slot, and render-time overlays for availability/text, image swaps, option prices and card ranges. `fetchMenuConfig()` runs once with a 3s `AbortController` timeout; any failure/invalid payload leaves the bundled catalog in place. Endpoint is `menu_config_url` (`/api/menu-config` default). Unit coverage: 292 tests across 49 suites.
- **CI/CD**: GitHub Actions workflow + push rule added. Ready for pipeline test.

## CI/CD

- **GitHub Actions**: `.github/workflows/ci.yml` — runs audit, lint, test, e2e and build on push to `main` and PRs. Node comes from `.nvmrc` (`node-version-file`), currently 26.15.0 LTS.
- **Netlify**: Auto-deploys on push to `main` via Netlify's own integration (`netlify.toml` configured).
- **Pipeline gates**: All five jobs (audit, lint, test, e2e, build) must pass before merge. The audit job runs `npm audit --audit-level=moderate` immediately after `npm ci`; the e2e job installs Chromium via `npx playwright install --with-deps chromium`, runs `npm run test:e2e` (its own Vite server on 5174) and uploads `playwright-report/`/`test-results/` on failure.

## Rules

- **NEVER push unless the user explicitly tells you to.** This is a hard rule. Commit locally all you want, but do not run `git push` without explicit user instruction.
- After a push, monitor GitHub Actions (`gh run watch`) and Netlify deploy until both are green. Iterate corrections on any failures.

## Conventions

- **TDD**: Testing Trophy — mostly integration tests over heavy-mock unit tests.
- **DRY/YAGNI**: Apply without hurting clarity.
- **Commits**: Granular, one logical change per commit. Never commit broken/unverified state.
- **Declaration files**: Every `*.d.ts` must live in `src/declarations/`; the only exceptions kept at `src/` root are `jsx.d.ts` and `vite-env.d.ts`. Enforced by `src/tests/declarations/layout.spec.ts`.
- **Stylesheets**: Every `*.scss`/`*.css` must live under `src/styles/` (globals, abstracts and CSS Modules alike). Enforced by `src/tests/styles/layout.spec.ts`.
- **Client copy**: All user-visible text (spinners, error fallbacks, `aria-label`s, alerts) must be pt-BR. English is acceptable only in developer-facing `console.*` diagnostics.
- **Asset paths**: Never hardcode `/img/...` in TS/TSX — use the recursively frozen `ASSET_PATHS` record from `src/config/assetPaths.ts` (or `imgPath(name)` for dynamic names, memoized in components). Static `index.html` meta tags are the only unavoidable literals.
- **Contact links**: build every WhatsApp URL with `whatsappLink(text)` from `src/config/contactLinks.ts` — the official click-to-chat format is `https://wa.me/<country+number>?text=<percent-encoded>`, and hand-built query strings corrupt accents, emoji and line breaks. The old `whatsa.me` shortener was a third-party service that no longer exists; `INSTAGRAM_URL` in the same module holds the profile. Foreign-site links track with `trackOutboundActivation()` (counts **and** flushes immediately), while in-page actions keep `trackElementActivation()` and the 30 s batch.
- **Scratch areas**: `.tmp/`, `utils/.llms/` and `.deprecated/` are gitignored — local dev artifacts only. Since 2026-12-11 the retired/original catalog archive is **not tracked** (history preserves it), so no file under `src/` or `src/tests/` may import from `.deprecated/`: a fresh CI clone would fail to resolve the module. Retired products/options are asserted as *absent from the live catalog*, not as present in the archive.
- **Touch targets**: keep interactive controls at ≥44×44px (2.75rem), including icon-only buttons such as the dialog close X — size the hit area, shrink the glyph with `background-size`.
- **No secrets**: Never print or commit secrets. None exist in this repo currently.
- **ESLint**: Flat config at `eslint.config.js`. Rules: `no-restricted-globals: off`, `react-hooks/exhaustive-deps: off`, `react/react-in-jsx-scope: off`, `react/prop-types: off`.

## Gotchas

- `handlersCmn.tsx` is ~3k lines — bare `jest.mock()` on it can behave unexpectedly (automock chokes on many `Map`-typed/generic exports). Prefer manual partial mocks.
- `interfaces.d.ts` and `types.d.ts` are `.d.ts` files — Jest 30 resolver needs `moduleNameMapper` for them (configured in `jest.config.cjs`).
- React 19 removed global `JSX` namespace — restored via `src/jsx.d.ts`.
- `textEncoder`/`TextDecoder` polyfill needed in Jest setup for `react-router-dom` v7 in jsdom (configured in `jest.config.cjs`).
- `package.json` `overrides` pin `glob@^14.0.6` and `minimatch@^11.0.9` **only inside Jest's dependency chain** — don't widen the `minimatch` override to ESLint: v11 changed the CJS export from a function to an object, which breaks ESLint's `const minimatch = require("minimatch")` usage. `babel-preset-current-node-syntax` also ships Babel 7 syntax plugins, so `@babel/core`/presets must stay on 7.x (Babel 8 root gives ERESOLVE warnings and an invalid `npm ls` tree).
- The `roots` slice holds React `Root` instances, so `immer`'s `enableMapSet()` is required and `serializableCheck` ignores `roots.rootsState` / `roots/setRoot`. Don't mutate the state `Map` directly — dispatch `setRoot`/`deleteRoot`; `src/index.tsx` uses `getRoot`/`registerRoot` helpers for its imperative boot sequence.
- `maintenance_mode` is read from the root `.env` by `src/config/maintenance.ts`. `vite.config.mts` injects it via `define` (bare `process.env.maintenance_mode`) so Jest stays safe — don't switch to `import.meta.env` without a Jest transform, and don't rename the bare expression or the replacement won't apply. The Redux store seeds `systemConfig.maintenanceMode` from it; the flag is enforced **inside** `MaintenanceModal`/`MaintenanceBar` (they render an empty fragment when false), not by commenting code out in `Header`. `Header` lives in a separate React root, so it is wrapped with `<Provider store={store}>` in `src/index.tsx`.
