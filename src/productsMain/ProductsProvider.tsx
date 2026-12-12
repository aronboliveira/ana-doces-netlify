import { ProductsProviderProps } from "../declarations/interfaces";
import { Product } from "../declarations/classes";
import { ErrorBoundary } from "react-error-boundary";
import GenericErrorComponent from "../errors/GenericErrorComponent";
import ProductGrid from "./ProductGrid";
import {
  adjustIdentifiers,
  capitalizeFirstLetter,
  normalizeSpacing,
  syncAriaStates,
} from "../handlersCmn";
import {
  htmlElementNotFound,
  numberError,
  stringError,
} from "../handlersErrors";
import { useEffect, useMemo, useRef } from "react";
import { Provider } from "react-redux";
import { nullishMenu } from "../declarations/types";
import SearchBar from "../interactives/SearchBar";
import { ASSET_PATHS } from "../config/assetPaths";
import { useAppDispatch, useAppSelector } from "../config/reduxHooks";
import { setMainItems, store } from "../config/store";
import {
  clearMenuUrl,
  menuItemSlug,
  readMenuParams,
} from "../config/menuParams";

function ProductsProviderContent({
  root,
  products,
  navigate,
  searchParams,
  setSearchParams,
}: ProductsProviderProps): JSX.Element {
  const menuRef = useRef<nullishMenu>(null);
  const dispatch = useAppDispatch();
  const productMaxPrices = useAppSelector(state => state.app.productMaxPrices);
  const subOptionsGroup = useMemo(
    () =>
      products
        .filter(
          product =>
            /caseiro/gis.test(product._name) ||
            /(festa|festivo|festivos|afetivo|afetivos|ferrero rocher)/gis.test(product._name) ||
            /(conjunto|saquinho)/gis.test(product._name) ||
            /torta/gis.test(product._name)
        )
        .map(product => {
          try {
            if (/bolo/gis.test(product._name)) {
              if (
                /(festa|festivo|festivos|afetivo|afetivos|ferrero rocher)/gis.test(product._name)
              ) {
                return {
                  name: product._name,
                  opts: [
                    ["pequeno", "médio", "grande"].map(subopt =>
                      capitalizeFirstLetter(subopt)
                    ),
                  ],
                };
              } else if (/caseiro/gis.test(product._name)) {
                return {
                  name: product._name,
                  opts: [
                    ["pequeno", "grande"].map(subopt =>
                      capitalizeFirstLetter(subopt)
                    ),
                  ],
                };
              } else
                throw stringError(
                  product._name,
                  `/bolo/gis && (/caseiro|festa|festivo|festivos|afetivo|afetivos|ferrero rocher)/gis`
                );
            } else if (/(conjunto|saquinho)/gis.test(product._name)) {
              if (/cookie/gis.test(product._name)) {
                return {
                  name: product._name,
                  opts: [
                    ["saco", "lata personalizada"].map(subopt =>
                      capitalizeFirstLetter(subopt)
                    ),
                  ],
                };
              } else if (/palha/gis.test(product._name)) {
                return {
                  name: product._name,
                  opts: [
                    ["75g", "150g"].map(subopt =>
                      capitalizeFirstLetter(subopt)
                    ),
                  ],
                };
              } else if (/brownie/gis.test(product._name)) {
                return {
                  name: product._name,
                  opts: [["saquinho"].map(subopt => capitalizeFirstLetter(subopt))],
                };
              } else
                throw stringError(
                  product._name,
                  `/(conjunto|saquinho)/gis && (/cookie|palha|brownie)/gis`
                );
            } else if (/torta/gis.test(product._name)) {
              return {
                name: product._name,
                opts: [
                  ["pequena", "média", "grande"].map(subopt =>
                    capitalizeFirstLetter(subopt)
                  ),
                ],
              };
            } else
              throw stringError(product._name, "/bolo/gis || /(conjunto|saquinho)/gis");
          } catch (e) {
            console.error(
              `Error executing mapping for product ${product._name}:\n${
                (e as Error).message
              }`
            );
            return { name: product._name, opts: [[]] };
          }
        }),
    [products]
  );
  const renderProducts = (products: ReadonlyArray<Product>) => {
    return products.map((product, i) => {
      return (
        <ErrorBoundary
          key={`errorBoundary_${product}_${i}_#${product?.id || `brk${i}`}`}
          FallbackComponent={() => (
            <GenericErrorComponent
              message={`Erro carregando informações sobre ${
                product._name || "Produto indefinido"
              }`}
              altRoot={root}
              altJsx={<ProductsProvider root={root} products={products} />}
            />
          )}
        >
          <ProductGrid
            key={`${product}_${i}_#${product?.id || `brk${i}`}`}
            name={product._name}
            id={product.id.toString().replaceAll(/\s/g, "-") ?? "noId"}
            price={product.price}
            imgSrc={product.imgSrc ?? ASSET_PATHS.img.placeholder}
            detail={product.detail}
            priceMax={productMaxPrices[product.id.toString().replaceAll(/\s/g, "-")]}
            footnote={product.footnote}
            unavailable={product.unavailable}
            unavailableText={product.unavailableText}
            imagePosition={product.imagePosition}
            options={product.options}
            subOptions={
              subOptionsGroup.find(
                (possibleProd: { name: string }) => possibleProd.name === product._name
              )?.opts || [[]]
            }
          />
        </ErrorBoundary>
      );
    });
  };
  useEffect(() => {
    setTimeout(() => {
      try {
        if (!(menuRef.current instanceof HTMLElement))
          throw htmlElementNotFound(
            menuRef.current,
            `validation of Menu Reference`,
            ["HTMLElement"]
          );
        syncAriaStates(menuRef.current);
      } catch (e) {
        console.error(
          `Error executing scheduled useEffect for Menu Reference for ${
            ProductsProvider.prototype.constructor.name
          }:${(e as Error).message}`
        );
      }
    }, 500);
  }, [menuRef]);
  useEffect(() => {
    try {
      const mainMenu = document.querySelector("menu");
      if (!(mainMenu instanceof HTMLMenuElement))
        throw htmlElementNotFound(mainMenu, `validation of Main Menu Query`, [
          "HTMLMenuElement",
        ]);
      adjustIdentifiers(mainMenu);
      dispatch(setMainItems(Array.from(mainMenu.querySelectorAll("li"))
        .map((item, j) => {
          try {
            if (!(item instanceof HTMLLIElement))
              throw htmlElementNotFound(item, `validation of List Item`, [
                "HTMLLIElement",
              ]);
            return [
              normalizeSpacing(
                item.id
                  .slice(0, item.id.indexOf("__"))
                  .replaceAll("®", "")
                  .replace("div-", "")
                  .replace("-—-conjunto", "")
                  .toLowerCase()
              ),
              j + 1,
            ];
          } catch (e) {
            console.error(
              `Error executing iteration ${j} for item list in main menu:${
                (e as Error).message
              }`
            );
            return ["invalid", -1];
          }
        })
        .filter(
          itemInfo =>
            itemInfo[0] !== "invalid" &&
            typeof itemInfo[1] === "number" &&
            itemInfo[1] >= 0
        )));
    } catch (e) {
      setTimeout(() => {
        !document.querySelector("menu") &&
          console.error(
            `Error executing procedure for listing main menu items:\n${
              (e as Error).message
            }`
          );
      }, 5000);
    }
    setTimeout(() => {
      // A dialog opened by the user before this settle delay already wrote
      // its product param; clicking the item again would close it.
      if (document.querySelector("dialog[open]")) return;
      // This effect runs once, so `mainItems` from the first render is still
      // empty. Read the live registry from the store instead of that closure.
      const knownSlugs = store
        .getState()
        .app.mainItems.map(item => String(item[0]));
      const { product } = readMenuParams();
      if (!product) return;
      if (!knownSlugs.includes(product)) {
        console.warn(`No matched item for pathname`);
        history.pushState({}, "", clearMenuUrl());
        return;
      }
      try {
        const mainMenu = document.querySelector("menu");
        if (!(mainMenu instanceof HTMLMenuElement))
          throw htmlElementNotFound(
            mainMenu,
            `validation of Main Menu Query during path read`,
            ["HTMLMenuElement"]
          );
        const items = mainMenu.querySelectorAll("li");
        if (items.length === 0)
          throw numberError(
            items.length,
            `validation of List Items length in Main Menu`
          );
        const matchedItem = Array.from(items).find(
          item => menuItemSlug(item.id) === product
        );
        if (!(matchedItem instanceof HTMLLIElement)) {
          console.warn(`No matched item for pathname`);
          history.pushState({}, "", clearMenuUrl());
          return;
        }
        matchedItem.scrollIntoView();
        // Reuses ProductGrid's own handler; the dialog then reads the
        // variation param itself when it mounts.
        matchedItem.click();
      } catch (e) {
        console.error(
          `Error executing procedure for modal pathing:\n${
            (e as Error).message
          }`
        );
      }
    }, 1000);
  }, []);
  const productsJsx = useMemo(
    () => renderProducts(products),
    [products, subOptionsGroup]
  );
  return (
    <menu id="mainMenu" ref={menuRef}>
      <SearchBar
        navigate={navigate}
        searchParams={searchParams}
        setSearchParams={setSearchParams}
      />
      {productsJsx}
    </menu>
  );
}

/** Self-wires the Redux store: this provider is mounted into several separate
 * React roots (and directly in tests), so it cannot rely on an outer Provider. */
export default function ProductsProvider(
  props: ProductsProviderProps
): JSX.Element {
  return (
    <Provider store={store}>
      <ProductsProviderContent {...props} />
    </Provider>
  );
}
