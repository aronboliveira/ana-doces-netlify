import ProductsProvider from "../productsMain/ProductsProvider";
import { createRoot } from "react-dom/client";
import GenericErrorComponent from "../errors/GenericErrorComponent";
import { ErrorBoundary } from "react-error-boundary";
import { htmlElementNotFound, numberError } from "../handlersErrors";
import { TableOrders } from "../tableComponents/TableOrders";
import CopyButtonsDiv from "../buttons/CopyButtonsDiv";
import ErrorMessageComponent from "../errors/ErrorMessageComponent";
import Home from "./Home";
import { useContext, useEffect, useMemo, useState } from "react";
import { ANA_DOCES_CATALOG, buildMenuProducts } from "../data/productCatalog";
import Spinner from "../callers/Spinner";
import { AppContext } from "./AppProvider";
import { voidishAppContext } from "../declarations/types";
import { useNavigate, useSearchParams } from "react-router-dom";
import { adjustIdentifiers } from "../handlersCmn";
import { Provider } from "react-redux";
import {
  resetProductMaxPrices,
  setMenuConfig,
  store,
} from "../config/store";
import { basePath } from "../config/basePath";
import { useAppDispatch, useAppSelector } from "../config/reduxHooks";
import { EMPTY_MENU_CONFIG, fetchMenuConfig } from "../config/menuConfig";
import { readMenuParams } from "../config/menuParams";
const AnadocesappFallback = () => <ErrorMessageComponent message="Erro carregando a página" />;

function AnaDocesAppContent(): JSX.Element {
  const navigate = useNavigate(),
    [searchParams, setSearchParams] = useSearchParams(),
    [rooted, setRooted] = useState<boolean>(false),
    [loaded, setLoaded] = useState<boolean>(false),
    [mounted, setMounted] = useState<number>(0),
    [finished, setFinish] = useState<boolean>(false),
    context = useContext<voidishAppContext>(AppContext);
  if (!context) throw new Error(`No valid context found.`);
  const dispatch = useAppDispatch(),
    menuConfig = useAppSelector(state => state.systemConfig.menuConfig),
    products = useMemo(
      () => buildMenuProducts(ANA_DOCES_CATALOG, menuConfig),
      [menuConfig]
    );
  const { rootsState, setRoot, deleteRoot } = context;
  // Fetch the sender app's snapshot once. Any failure leaves the bundled
  // catalog in place, so the menu never depends on the network being up.
  useEffect(() => {
    let active = true;
    dispatch(setMenuConfig({ config: EMPTY_MENU_CONFIG, status: "loading" }));
    void fetchMenuConfig().then(config => {
      if (!active) return;
      // A new snapshot can lower prices; drop maxima derived from the old one
      // before the product list is rebuilt.
      dispatch(resetProductMaxPrices());
      dispatch(
        setMenuConfig({
          config: config ?? EMPTY_MENU_CONFIG,
          status: config ? "ready" : "fallback",
        })
      );
    });
    return () => {
      active = false;
    };
  }, [dispatch]);
  useEffect(() => {
    const mainEl =
      document.getElementById("mainRoot") ??
      document.querySelector(".mainRoot");
    try {
      if (!(mainEl instanceof HTMLElement))
        throw htmlElementNotFound(mainEl, `validation of <main>`, [
          "HTMLElement",
        ]);
      if (!rootsState || !rootsState.has(`${mainEl.id}`)) {
        const mainRoot = createRoot(mainEl);
        setRoot(`${mainEl.id}`, mainRoot).then(() => {
          !rooted && setRooted(true);
        });
      }
    } catch (e) {
      console.error(
        `Error executing attempt to create Main Root:\n${(e as Error).message}`,
      );
    }
  }, [rootsState, setRoot]);
  useEffect(() => {
    try {
      if (!rooted)
        throw new Error(`Component wasn't rooted. Aborting process.`);
      const prodTry = async () => {
        try {
          const mainEl = document.getElementById("mainRoot");
          if (!(mainEl instanceof HTMLElement))
            throw htmlElementNotFound(mainEl, `validation of mainEl`, [
              "HTMLElement",
            ]);
          if (!rootsState.get(`${mainEl.id}`)) {
            console.warn("!REDUCER: reducing failed");
            throw new Error("INIT: failed to root <main>");
          }
          rootsState.get(`${mainEl.id}`).render(<Home />);
          setTimeout(() => {
            document.getElementById("productsRoot") &&
              !loaded &&
              setLoaded(true);
          }, 200);
          setTimeout(() => {
            document.getElementById("productsRoot") &&
              !loaded &&
              setLoaded(true);
          }, 400);
        } catch (e) {
          console.error(`Error executing prodTry:\n${(e as Error).message}`);
        }
      };
      prodTry().then(() => {
        prodTry().then(() => {
          if (!document.getElementById("productsRoot")) {
            const prodInterv = setInterval(() => {
              if (document.getElementById("productsRoot")) {
                !loaded && setLoaded(true);
                clearInterval(prodInterv);
              }
              const mainEl = document.getElementById("mainRoot");
              if (!(mainEl instanceof HTMLElement))
                throw htmlElementNotFound(mainEl, `validation of mainEl`, [
                  "HTMLElement",
                ]);
              if (!rootsState.get(`${mainEl.id}`)) {
                console.warn("!REDUCER: reducing failed");
                throw new Error("INIT: failed to root <main>");
              }
              rootsState.get(`${mainEl.id}`).render(<Home />);
            }, 200);
            setTimeout(() => {
              clearInterval(prodInterv);
            }, 2000);
          }
        });
      });
      const prodInterv = setInterval(() => {
        if (document.getElementById("productsRoot")) {
          setLoaded(true);
          clearInterval(prodInterv);
        }
        const mainEl = document.getElementById("mainRoot");
        if (mainEl instanceof HTMLElement) {
          if (rootsState.get(`${mainEl.id}`)) {
            rootsState.get(`${mainEl.id}`).render(<Home />);
          } else {
            console.warn("INIT: failed to root <main>");
            console.warn("!REDUCER: reducing failed");
          }
        }
      }, 100);
      setTimeout(() => {
        clearInterval(prodInterv);
      }, 2000);
    } catch (e) {
      setTimeout(() => {
        !document.querySelector("li") &&
          console.error(
            `Error executing useEffect for rooted:\n${(e as Error).message}`,
          );
      }, 5000);
    }
  }, [rooted]);
  useEffect(() => {
    try {
      if (!rootsState)
        throw new Error(
          `No state for roots available. Aborting build attempts.`,
        );
      if (!loaded)
        throw new Error(`Home wasn't loaded. Aborting build attempts.`);
      const buildAttempt = setInterval(() => {
        if (
          mounted === 3 ||
          (document.querySelectorAll(".divProduct").length > 2 &&
            document.querySelector("table") &&
            document.getElementById("anchorChame_no_Whatsapp"))
        ) {
          clearInterval(buildAttempt);
          return;
        }
        const productRoot = document.getElementById("productsRoot");
        try {
          if (!(productRoot instanceof HTMLElement))
            throw htmlElementNotFound(productRoot, `validating productRoot`, [
              "HTMLElement",
            ]);
          if (!rootsState.get(`${productRoot.id}`)) {
            setRoot(`${productRoot.id}`, createRoot(productRoot));
            setMounted(1);
          } else setMounted(1);
        } catch (err) {
          console.error(
            `Error fetching root for products: ${(err as Error).message}`,
          );
        }
        try {
          const rootTab = document.getElementById("rootTab");
          if (!(rootTab instanceof HTMLElement))
            throw htmlElementNotFound(
              rootTab,
              `Root Element for Table of orders`,
              ["HTMLElement"],
            );
          if (!rootsState.get(`${rootTab.id}`)) {
            setRoot(`${rootTab.id}`, createRoot(rootTab));
            setMounted(2);
          } else setMounted(2);
        } catch (e) {
          console.error(
            `Error fetching root for Table of orders: ${(e as Error).message}`,
          );
        }
        try {
          const divBtns = document.getElementById("divBtns");
          if (!(divBtns instanceof HTMLElement))
            throw htmlElementNotFound(
              divBtns,
              `Root Element for Copying Buttons`,
              ["HTMLElement"],
            );
          if (!rootsState.get(`${divBtns.id}`)) {
            setRoot(`${divBtns.id}`, createRoot(divBtns));
            setMounted(3);
          } else setMounted(3);
        } catch (e) {
          console.error(
            `Error rendering CopyButtonsDiv:\n${(e as Error).message}`,
          );
        }
      }, 100);
      setTimeout(() => {
        clearInterval(buildAttempt);
      }, 5000);
    } catch (eL) {
      setTimeout(() => {
        !document.querySelector("li") &&
          console.error(
            `Error executing routine for loaded block:\n${
              (eL as Error).message
            }`,
          );
      }, 5000);
    }
  }, [loaded]);
  useEffect(() => {
    try {
      setTimeout(() => {
        if (mounted < 3 && !document.querySelector("li")) {
          throw numberError(mounted, `validation of mounted value`);
        }
      }, 5000);
      if (mounted >= 3) {
        const renderTry = async (): Promise<void> => {
          const productRoot = document.getElementById("productsRoot");
          if (!(productRoot instanceof HTMLElement))
            throw htmlElementNotFound(
              productRoot,
              `validation of productRoot`,
              ["HTMLElement"],
            );
          if (!rootsState.has(`${productRoot.id}`))
            throw new Error(`Error validating productRoot`);
          const ProductsProviderCall = (
            <ProductsProvider
              root={rootsState.get(`${productRoot.id}`)}
              navigate={navigate}
              searchParams={searchParams}
              setSearchParams={setSearchParams}
              products={products}
            />
          );
          rootsState
            .get(`${productRoot.id}`)
            .render(
              <ErrorBoundary
                FallbackComponent={() => (
                  <GenericErrorComponent
                    message={"Erro carregando menu!"}
                    altRoot={rootsState.get(`${productRoot.id}`)}
                    altJsx={ProductsProviderCall}
                  />
                )}
              >
                {ProductsProviderCall}
              </ErrorBoundary>,
            );
          try {
            const rootTab = document.getElementById("rootTab");
            if (!(rootTab instanceof HTMLElement))
              throw htmlElementNotFound(rootTab, `validation of rootTab`, [
                "HTMLElement",
              ]);
            if (!rootsState.has(`${rootTab.id}`))
              throw new Error(`Error validating root for rootTab`);
            rootsState.get(`${rootTab.id}`).render(<TableOrders />);
          } catch (e) {
            console.error(
              `Error executing rendering for rootTab:\n${(e as Error).message}`,
            );
          }
          try {
            const divBtns = document.getElementById("divBtns");
            if (!(divBtns instanceof HTMLElement))
              throw htmlElementNotFound(
                divBtns,
                `validation of divBtns root element`,
                ["HTMLElement"],
              );
            if (!rootsState.has(`${divBtns.id}`))
              throw new Error(`Error validating root for rootTab`);
            rootsState.get(`${divBtns.id}`).render(<CopyButtonsDiv />);
          } catch (e) {
            console.error(
              `Error executing rendering for divBtns:\n${(e as Error).message}`,
            );
          }
        };
        renderTry().then(() => {
          setTimeout(() => {
            if (
              !document.getElementById("logoHeader") ||
              !document.getElementById("copyBtnWp") ||
              !document.getElementById("tbodyOrders") ||
              !document.querySelector(".caller") ||
              document.querySelector(".spinner")
            ) {
              const renderAttempt = setInterval(() => {
                if (
                  document.getElementById("logoHeader") &&
                  document.getElementById("copyBtnWp") &&
                  document.getElementById("tbodyOrders") &&
                  document.querySelector(".caller") &&
                  !document.querySelector(".spinner")
                )
                  clearInterval(renderAttempt);
                renderTry();
              });
              setTimeout(() => {
                clearInterval(renderAttempt);
              }, 5000);
            }
          }, 1000);
        });
      } else {
        setTimeout(() => {
          !document.querySelector("li") &&
            console.warn(`!ROOT: mounted number not enough: ${mounted}.`);
        }, 5000);
      }
    } catch (e) {
      console.error(
        `Error executing useEffect for mounted:\n${(e as Error).message}`,
      );
    }
    setFinish(true);
  }, [mounted, products]);
  useEffect(() => {
    if (!finished) return;
    adjustIdentifiers();
  }, [finished]);
  useEffect(() => {
    const clearLocalRoots = (): void => {
      if (rootsState.has("productsRoot")) {
        rootsState.get("productsRoot").unmount();
        deleteRoot?.("productRoot");
      }
      if (rootsState.has(`rootTab`)) {
        rootsState.get(`rootTab`).unmount();
        deleteRoot?.("rootTab");
      }
      if (rootsState.has(`divBtns`)) {
        rootsState.get(`divBtns`).unmount();
        deleteRoot?.("divBtns");
      }
      if (rootsState.has("divCallers")) {
        rootsState.get(`divCallers`).unmount();
        deleteRoot?.("divCallers");
      }
    };
    setInterval(() => {
      // A product param means a deep link is pending or its dialog is open;
      // ProductsProvider / clearURLAfterModal own the URL in that case.
      if (readMenuParams().product) return;
      if (
        !document.querySelector("dialog") ||
        (document.querySelector(".searchBarInp") instanceof HTMLInputElement &&
          (document.querySelector(".searchBarInp") as HTMLInputElement)
            .value === "" &&
          !/\?&/gi.test(location.href))
      )
        if (!/\?q=/g.test(location.href)) history.pushState({}, "", basePath);
        else {
          if (/\?&/.test(location.href))
            history.pushState(
              {},
              "",
              location.href.slice(0, location.href.indexOf("?&")),
            );
        }
    }, 2000);
    setTimeout(() => {
      if (readMenuParams().product) return;
      if (!document.querySelector("dialog"))
        history.pushState({}, "", basePath);
    }, 3000);
    return clearLocalRoots();
  }, []);
  return (
    <ErrorBoundary
      FallbackComponent={AnadocesappFallback}
    >
      <div id="mainRoot" className="mainRoot">
        <Spinner
          spinnerClass="spinner-grow"
          spinnerColor="text-light"
          message="Carregando aplicativo..."
        />
      </div>
    </ErrorBoundary>
  );
}

/** Self-wires the Redux store (like `ProductsProvider`) so the component can
 * read the menu snapshot even when rendered without an outer `<Provider>`
 * (tests, or a future independent mount). */
export default function AnaDocesApp(): JSX.Element {
  return (
    <Provider store={store}>
      <AnaDocesAppContent />
    </Provider>
  );
}
