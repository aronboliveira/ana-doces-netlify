/** Single source of truth for asset locations. Change the roots here and every
 * consumer (catalog, components, docs-driven fixtures) follows automatically. */
export const ASSET_ROOTS = Object.freeze({
  web: "/",
  img: "/img/",
  legacyImg: "../public/img/",
  site: "https://anadocesapp.netlify.app/",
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
    logo: imgPath("AnaDoces_colorido.png"),
    placeholder: imgPath("x-octagon.svg"),
    authors: {
      cristina: imgPath("ana_cristina.jpeg"),
    },
    products: {
      brownieSimples: imgPath("simples_brownie_generic.jpeg"),
      brownieRecheado: imgPath("brownie_generic.jpeg"),
      miniBrownieRecheado: imgPath("mini_brownie_generic.jpeg"),
      miniBrownieBag: imgPath("brownie-bag.png"),
      miniBrownieJar: imgPath("brownie-jar.png"),
      cookieRecheado: imgPath("cookie_generic.jpeg"),
      miniCookie: imgPath("mini-cookie.jpeg"),
      miniCookieBag: imgPath("cookie-bag.png"),
      miniCookieJar: imgPath("cookie-jar.png"),
      geleiaMorango: imgPath("geleia-de-morango.jpeg"),
      palhaGourmet: imgPath("palha-gourmet-2.jpeg"),
      copoFelicidade: imgPath("copo-da-felicidade.jpg"),
      pavePote: imgPath("pave-no-pote.jpeg"),
      boloPote: imgPath("bolo-de-pote.jpeg"),
      boloRedVelvet: imgPath("bolo-red-velvet.jpg"),
      boloCaseiro: imgPath("bolo-caseiro-v2.jpeg"),
      boloFesta: imgPath("bolo-de-festa.jpeg"),
      tacaRecheada: imgPath("taca-recheada.jpeg"),
      tortaLimao: imgPath("torta-limao.jpeg"),
      travessaRecheada: imgPath("travessa-recheada.jpeg"),
    },
    social: {
      // index.html keeps literal URLs (static meta tags), but this is the
      // canonical image those cards must point at: Brownie Recheado.
      card: imgPath("brownie_generic.jpeg"),
      cardFallback: imgPath("brownie_generic.jpeg"),
    },
    icons: {
      appleTouchIphone60: imgPath("apple-touch-icon-iphone-60x60.png"),
      appleTouchIphone120: imgPath(
        "apple-touch-icon-iphone-retina-120x120.png",
      ),
      appleTouchIpad76: imgPath("apple-touch-icon-ipad-76x76.png"),
      appleTouchIpad152: imgPath("apple-touch-icon-ipad-retina-152x152.png"),
    },
  },
  legacy: {
    // Kept for the Product constructor's historical default value.
    placeholder: `${ASSET_ROOTS.legacyImg}x-octagon.svg`,
  },
} as const satisfies AssetPathRecord);
