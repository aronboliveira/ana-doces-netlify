/** Single source of truth for asset locations. Change the roots here and every
 * consumer (catalog, components, docs-driven fixtures) follows automatically. */
export const ASSET_ROOTS = Object.freeze({
  web: "/",
  img: "/img/",
  legacyImg: "../public/img/",
  site: "https://anadoces-menu.netlify.app/",
} as const);

/** Builds a path under /img/ — handy for dynamic names that still need the
 * centralized root (wrap in useMemo/useCallback when derived in a component). */
export const imgPath = (fileName: string): string =>
  `${ASSET_ROOTS.img}${fileName}`;

export type AssetPathRecord = {
  readonly [key: string]: string | AssetPathRecord;
};

function deepFreeze<T extends AssetPathRecord>(tree: T): Readonly<T> {
  Object.values(tree).forEach((value) => {
    if (typeof value === "object" && value !== null)
      deepFreeze(value as AssetPathRecord);
  });
  return Object.freeze(tree);
}

export const ASSET_PATHS = deepFreeze({
  img: {
    logo: imgPath("AnaDoces_colorido.webp"),
    placeholder: imgPath("x-octagon.svg"),
    authors: {
      cristina: imgPath("ana_cristina.webp"),
    },
    products: {
      brownieSimples: imgPath("simples_brownie_generic.webp"),
      brownieRecheado: imgPath("brownie_generic.webp"),
      miniBrownieRecheado: imgPath("mini_brownie_generic.webp"),
      miniBrownieBag: imgPath("brownie-bag.webp"),
      miniBrownieJar: imgPath("brownie-jar.webp"),
      cookieRecheado: imgPath("regular-cookie.webp"),
      cookieSemRecheio: imgPath("brown-butter-cookie.webp"),
      miniCookie: imgPath("mini-cookie.webp"),
      miniCookieBag: imgPath("cookie-bag.webp"),
      miniCookieJar: imgPath("cookie-jar.webp"),
      geleiaMorango: imgPath("geleia-de-morango.webp"),
      palhaGourmet: imgPath("palha-gourmet-2.webp"),
      copoFelicidade: imgPath("copo-da-felicidade.webp"),
      pavePote: imgPath("pave-no-pote.webp"),
      boloPote: imgPath("bolo-de-pote.webp"),
      boloRedVelvet: imgPath("bolo-red-velvet.webp"),
      boloCaseiro: imgPath("bolo-caseiro-v2.webp"),
      boloFesta: imgPath("bolo-de-festa.webp"),
      tacaRecheada: imgPath("taca-recheada.webp"),
      tortaLimao: imgPath("torta-limao.webp"),
      travessaRecheada: imgPath("travessa-recheada.webp"),
    },
    social: {
      // index.html keeps literal URLs (static meta tags), but this is the
      // canonical image those cards must point at: Brownie Recheado.
      card: imgPath("brownie_generic.webp"),
      cardFallback: imgPath("brownie_generic.webp"),
    },
    icons: {
      appleTouchIphone60: imgPath("apple-touch-icon-iphone-60x60.webp"),
      appleTouchIphone120: imgPath(
        "apple-touch-icon-iphone-retina-120x120.webp",
      ),
      appleTouchIpad76: imgPath("apple-touch-icon-ipad-76x76.webp"),
      appleTouchIpad152: imgPath("apple-touch-icon-ipad-retina-152x152.webp"),
    },
  },
  legacy: {
    // Kept for the Product constructor's historical default value.
    placeholder: `${ASSET_ROOTS.legacyImg}x-octagon.svg`,
  },
} as const satisfies AssetPathRecord);
