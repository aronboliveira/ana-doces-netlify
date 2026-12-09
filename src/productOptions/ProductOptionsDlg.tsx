import { ProductOptionsDlgProps } from "../declarations/interfaces";
import { useRef, useEffect, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "../config/reduxHooks";
import { setProductMaxPrice } from "../config/store";
import {
  applySizeFilter,
  normalizeSize,
  SIZES,
  type SizeKey,
} from "./sizePrices";
import {
  applyTablePrices,
  maxPriceFor,
} from "../data/priceTable";
import { Root, createRoot } from "react-dom/client";
import {
  nullishDlg,
  nullishMenu,
  nullishEl,
  voidishLooseNum,
} from "../declarations/types";
import { ProductOption } from "../declarations/classes";
import {
  argsError,
  typeError,
  numberError,
  elementNotFound,
  htmlElementNotFound,
  stringError,
} from "../handlersErrors";
import { ErrorBoundary } from "react-error-boundary";
import GenericErrorComponent from "../errors/GenericErrorComponent";
import ErrorMessageComponent from "../errors/ErrorMessageComponent";
import ProductOptionGrid from "./ProductOptionGrid";
import {
  adjustIdentifiers,
  applySubOptParam,
  attemptRender,
  clearURLAfterModal,
  isClickOutside,
  syncAriaStates,
} from "../handlersCmn";
import SuboptionsCont from "../suboptions/SuboptionsCont";
import Spinner from "../callers/Spinner";
import { useParams } from "react-router-dom";
import SearchBar from "../interactives/SearchBar";
import styles from "../styles/ProductOptionsDlg.module.scss";

const ProductOptionsDlgFallback = () => (
  <ErrorMessageComponent message="Erro carregando janela modal!" />
);

export default function ProductOptionsDlg({
  shouldShowOptions = true,
  options = [],
  subOptions = [[""]],
  root = null,
  setOptions = undefined,
  productId,
  productName,
}: ProductOptionsDlgProps): JSX.Element {
  const fallbackDialog = useMemo(
    () => (
      <ProductOptionsDlg
        setOptions={setOptions}
        shouldShowOptions={shouldShowOptions}
        options={options}
        root={root}
        subOptions={subOptions}
      />
    ),
    [options, setOptions, shouldShowOptions, subOptions, root]
  );
  const params = useParams<{ options: string; subOptions: string }>();
  if (params.options && params.subOptions) {
    options = JSON.parse(
      decodeURIComponent(params.options)
    ) as Array<ProductOption>;
    subOptions = JSON.parse(decodeURIComponent(params.subOptions)) as Array<
      string[]
    >;
  }
  const dispatch = useAppDispatch();
  const menuConfig = useAppSelector(state => state.systemConfig.menuConfig);
  const optionsRef = useRef<nullishDlg>(null);
  const sizeFromUrl = (): SizeKey | undefined => {
    const marker = location.href.indexOf("&Op-");
    if (marker < 0) return undefined;
    return normalizeSize(
      decodeURIComponent(location.href.slice(marker + 4).split("&")[0])
    );
  };
  const activeSizeRef = useRef<SizeKey>(sizeFromUrl() ?? "pequeno");
  // Largest reachable price: every option price plus its Grande (+10%)
  // variation, persisted once so the main-menu card shows the true maximum.
  useEffect(() => {
    if (!productId) return;
    const parsePrice = (raw: string) =>
      Number.parseFloat(raw.replace(/[^\d,]/g, "").replace(",", "."));
    // Exact largest reachable price across every size, taking admin overrides
    // into account. Falls back to the option rows when the product isn't in
    // the price table (standalone/test renders).
    const tableMax = productName
      ? Math.max(
          0,
          ...SIZES.map(size =>
            maxPriceFor(productName, options, size, menuConfig)
          )
        )
      : 0;
    const optionMax = Math.max(
      0,
      ...(options ?? []).flatMap(option => {
        const value = parsePrice(option?.price ?? "");
        return Number.isFinite(value) ? [value] : [];
      })
    );
    const derivedMax = Math.max(tableMax, optionMax);
    if (derivedMax > 0)
      dispatch(setProductMaxPrice({ id: productId, value: derivedMax }));

    // Real radio interactions may reveal higher values (e.g. legacy size
    // factors); accumulate whatever the user actually reaches.
    const dialog = optionsRef.current;
    if (!dialog) return;
    const handleChange = (ev: Event) => {
      if (
        !(ev.target instanceof HTMLInputElement) ||
        ev.target.type !== "radio"
      )
        return;
      const size = normalizeSize(ev.target.value);
      if (size) {
        activeSizeRef.current = size;
        applySizeFilter(dialog, size);
        applyTablePrices(dialog, size, menuConfig);
        dialog.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(
          radio => {
            radio.checked = radio === ev.target;
            radio.setAttribute("aria-checked", String(radio.checked));
          }
        );
        const reached = productName
          ? maxPriceFor(productName, options, size, menuConfig)
          : 0;
        if (reached > 0)
          dispatch(setProductMaxPrice({ id: productId, value: reached }));
        return;
      }
      let reached = 0;
      dialog.querySelectorAll<HTMLElement>(".opSpanPrice").forEach(el => {
        const value = parsePrice(el.innerText);
        if (Number.isFinite(value)) reached = Math.max(reached, value);
      });
      if (reached > 0)
        dispatch(setProductMaxPrice({ id: productId, value: reached }));
    };
    dialog.addEventListener("change", handleChange);
    return () => dialog.removeEventListener("change", handleChange);
  }, [productId, productName, options, dispatch, menuConfig]);

  const menuRef = useRef<nullishMenu>(null);
  useEffect(() => {
    const renderOptions = (
      options: Array<ProductOption>,
      op: nullishEl,
      menuRoot: Root
    ) => {
      let relLiId: voidishLooseNum = op
        ?.closest("li")
        ?.id.replaceAll(/[^0-9]*/g, "");
      try {
        if (
          !Array.isArray(options) ||
          !options.every(
            option => option instanceof Object && "opName" in option
          ) ||
          !(op instanceof EventTarget) ||
          !(menuRoot instanceof Object && "_internalRoot" in menuRoot)
        )
          throw argsError([
            "Array<ProductOption>",
            "EventTarget",
            "React.Root",
          ]);
        const context = `Closest or sibiling <li> of the menu id, related to ${
          op?.id || `UNIDENTIFIED ${op?.tagName ?? "UNTAGGED"} REFERENCE`
        }`;
        try {
          !relLiId &&
            op?.previousElementSibling instanceof HTMLLIElement &&
            (relLiId = op.previousElementSibling.id);
          if (relLiId) {
            relLiId = relLiId.slice(relLiId.indexOf("__") + 1);
          } else throw typeError(relLiId, context, ["string"]);
        } catch (err) {
          console.error(`Error validating relLiId:
          ${(err as Error).message}`);
        }
        if (
          !op?.closest("li") &&
          op?.previousElementSibling instanceof HTMLLIElement
        ) {
          if (relLiId) {
            while (relLiId.slice(0, 1) === "0" || relLiId.slice(0, 1) === "_")
              relLiId = relLiId.slice(1);
            if (Number.isFinite(parseInt(relLiId))) {
              relLiId = parseInt(relLiId) as number;
              //rendering of options
              const optionsJsx = options.map((option, i) => {
                return i === 0 ? (
                  <ErrorBoundary
                    key={`errorBoundary_${option.__id ?? `brk${i + 1}`}`}
                    FallbackComponent={() => (
                      <GenericErrorComponent
                        message={`Erro carregando informações sobre ${
                          options[relLiId as number]?.opName ||
                          "Nome indefinido"
                        }`}
                        altRoot={root}
                        altJsx={
                          <ProductOptionGrid
                            productName={productName}
                            opName={option.opName}
                            desc={option.desc}
                            price={option.price}
                            _id={option.id}
                            size={option.size}
                            root={fallbackDialog}
                          />
                        }
                      />
                    )}
                  >
                    <SearchBar />
                    <ProductOptionGrid
                      productName={productName}
                      key={`grid_${option.__id}`}
                      opName={option.opName}
                      price={option.price}
                      desc={option.desc}
                      _id={option.id}
                      __id={option.__id}
                      size={option.size}
                      root={fallbackDialog}
                    />
                  </ErrorBoundary>
                ) : (
                  <ErrorBoundary
                    key={`errorBoundary_${option.__id ?? `brk${i + 1}`}`}
                    FallbackComponent={() => (
                      <GenericErrorComponent
                        message={`Erro carregando informações sobre ${
                          options[relLiId as number]?.opName ||
                          "Nome indefinido"
                        }`}
                        altRoot={root}
                        altJsx={
                          <ProductOptionGrid
                            productName={productName}
                            opName={option.opName}
                            desc={option.desc}
                            price={option.price}
                            _id={option.id}
                            size={option.size}
                            root={fallbackDialog}
                          />
                        }
                      />
                    )}
                  >
                    <ProductOptionGrid
                      productName={productName}
                      key={`grid_${option.__id}`}
                      opName={option.opName}
                      price={option.price}
                      desc={option.desc}
                      _id={option.id}
                      __id={option.__id}
                      size={option.size}
                      root={fallbackDialog}
                    />
                  </ErrorBoundary>
                );
              });
              const menuInterv = setInterval(() => {
                if (
                  !attemptRender(menuRoot, menuRef.current, ...optionsJsx) ||
                  !menuRef.current ||
                  !document.querySelector("dialog")
                )
                  clearInterval(menuInterv);
              }, 200);
              const clearInterv = setInterval(() => {
                if (!document.querySelector("dialog"))
                  clearInterval(menuInterv);
              }, 100);
              setTimeout(() => {
                if (menuRef.current?.querySelector("spinner"))
                  menuRoot.render(
                    <ErrorMessageComponent message="Erro carregando o cardápio" />
                  );
                clearInterval(menuInterv);
              }, 5000);
              setTimeout(() => {
                clearInterval(clearInterv);
              }, 6000);
            } else throw numberError(parseInt(relLiId), context);
          } else throw typeError(relLiId, context, ["string"]);
        } else
          throw elementNotFound(
            op?.closest("li") ?? op?.previousElementSibling,
            context,
            ["Element"]
          );
      } catch (err) {
        console.error(`Error validating arguments for Options: 
        ${(err as Error).message}
        Checks:
        1. Ref: ${optionsRef ?? "ERROR"};
        2. Current: ${optionsRef?.current ?? "ERROR"};
        3. Closest <li>: ${
          op?.closest("li") ?? op?.previousElementSibling ?? "ERROR"
        };
        4. Closest <li> id: ${
          op?.closest("li")?.id ?? op?.previousElementSibling?.id ?? "ERROR"
        };
        5. Replaced closest <li> id: ${
          op?.closest("li")?.id.replaceAll(/[^0-9]*/g, "") ??
          op?.previousElementSibling?.id.replaceAll(/[^0-9]*/g, "") ??
          "ERROR"
        }
        6. previousElementSibling : ${op?.previousElementSibling?.id ?? "ERROR"}`);
      }
    };
    if (menuRef.current instanceof HTMLElement) {
      const menuRoot = createRoot(menuRef.current!);
      renderOptions(options, optionsRef.current, menuRoot);
      setTimeout(() => {
        const dialog = optionsRef.current;
        if (dialog) {
          applySizeFilter(dialog, activeSizeRef.current);
          applyTablePrices(dialog, activeSizeRef.current, menuConfig);
        }
      }, 600);
    } else
      elementNotFound(
        menuRef.current,
        `Reference for Options Menu related to ${optionsRef.current?.id ?? "ERROR"}`,
        ["HTMLElement"]
      );
  }, [menuRef, options, root, setOptions, shouldShowOptions, subOptions, menuConfig]);
  useEffect(() => {
    const handleKeyPress = (press: KeyboardEvent) => {
      if (press.key === "Escape") {
        setOptions && setOptions(!shouldShowOptions);
        if (optionsRef.current) {
          shouldShowOptions
            ? optionsRef.current.showModal()
            : optionsRef.current.close();
        }
      }
    };
    try {
      if (!(optionsRef.current instanceof HTMLDialogElement))
        throw htmlElementNotFound(
          optionsRef.current,
          `validation of current Options Dialog Reference`,
          ["HTMLDialogElement"]
        );
      try {
        if (!(optionsRef.current.parentElement instanceof Element))
          throw elementNotFound(
            optionsRef.current.parentElement,
            `validation of Parent Element for current Options Dialog Reference`,
            ["Element"]
          );
        let sufixOptionsId = optionsRef.current.previousElementSibling?.id;
        if (
          !sufixOptionsId ||
          sufixOptionsId === "" ||
          !(optionsRef.current.previousElementSibling instanceof HTMLLIElement)
        ) {
          const liSet = optionsRef.current.parentElement.querySelectorAll("li");
          const dialogMatch = Array.from(
            optionsRef.current.parentElement.querySelectorAll("dialog")
          ).findIndex(dialog => dialog === optionsRef.current);
          dialogMatch
            ? (sufixOptionsId = liSet[dialogMatch].id)
            : console.warn(
                `Error matching <li> with <dialog> when filling id by index`
              );
        }
        optionsRef.current.id = optionsRef.current.id.replace(
          "unfilled",
          `${sufixOptionsId || ""}`
        );
        try {
          const optionHeader =
            optionsRef.current.querySelector(".menuOpH") ||
            optionsRef.current.querySelector("h2") ||
            Array.from(optionsRef.current.querySelectorAll("*")).filter(
              el => el instanceof HTMLHeadingElement
            )[0];
          if (!(optionHeader instanceof HTMLElement))
            throw htmlElementNotFound(
              optionHeader,
              `validation of Header instance for Options Dialog`
            );
          if (!/opções/gis.test(optionHeader.innerText))
            optionHeader.textContent = "Opções";
          if (!sufixOptionsId)
            throw stringError(sufixOptionsId, `any string for a product name`);
          const underLineIndex = optionHeader.innerText.indexOf("__") - 3;
          optionHeader.appendChild(
            Object.assign(document.createElement("span"), {
              className: "menuOpHNameChunk",
              id: `${sufixOptionsId
                .replace("div-", "")
                .slice(0, underLineIndex)
                .replace("Pave", "Pavê")
                .replace("pave", "pavê")}`,
              innerText: `${sufixOptionsId
                .replace("div-", "")
                .replaceAll("-", " ")
                .slice(0, underLineIndex)
                .replace("Pave", "Pavê")
                .replace("pave", "pavê")}`,
            })
          );
        } catch (eH) {
          console.error(
            `Error executing Routine for naming Option Header:\n${
              (eH as Error).message
            }`
          );
        }
      } catch (e) {
        console.error(
          `Error executing routine for filling Options Dialog Reference id:\n${
            (e as Error).message
          }`
        );
      }
      shouldShowOptions && optionsRef.current.showModal();
      optionsRef.current.addEventListener("click", click => {
        if (
          isClickOutside(click, optionsRef.current!).some(
            coord => coord === true
          )
        ) {
          setOptions && setOptions(!shouldShowOptions);
          shouldShowOptions
            ? optionsRef.current?.showModal()
            : optionsRef.current?.close();
        }
      });
      addEventListener("keydown", press => handleKeyPress(press));
      if (optionsRef.current instanceof HTMLElement) {
        setTimeout(() => {
          syncAriaStates(optionsRef.current);
        }, 300);
      }
    } catch (e) {
      console.error(
        `Error executing useEffect for Options Dialog Reference:\n${
          (e as Error).message
        }`
      );
    }
    return () => removeEventListener("keydown", handleKeyPress);
  }, [optionsRef, setOptions, shouldShowOptions]);
  useEffect(() => {
    const dialog = optionsRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement as HTMLElement;
    dialog.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const focusableElements = dialog.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };
    dialog.addEventListener("keydown", handleKeyDown);
    return () => {
      dialog.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, []);
  useEffect(() => {
    try {
      if (!(optionsRef.current instanceof HTMLElement))
        throw htmlElementNotFound(
          optionsRef.current,
          `validation of Options Reference`
        );
      //definition of pushed history state
      if (optionsRef.current.id !== "") {
        let optionTextRef = "brownie-simples";
        if (/bolo/gi.test(optionsRef.current.id)) {
          if (/caseiro/gi.test(optionsRef.current.id))
            optionTextRef = "bolo-caseiro";
          else if (/(festa|festivo|festivos|afetivo|afetivos)/gi.test(optionsRef.current.id))
            optionTextRef = "bolo-de-festa";
          else if (/pote/gi.test(optionsRef.current.id))
            optionTextRef = "bolo-de-pote";
        } else if (/brownie/gi.test(optionsRef.current.id)) {
          if (/recheado/gi.test(optionsRef.current.id))
            optionTextRef = "brownie-recheado";
          if (/mini/gi.test(optionsRef.current.id))
            optionTextRef = "mini-brownie-recheado";
        } else if (/cookie/gi.test(optionsRef.current.id)) {
          if (/recheado/gi.test(optionsRef.current.id))
            optionTextRef = "cookie-recheado";
          if (/mini/gi.test(optionsRef.current.id))
            optionTextRef = "mini-cookie";
        } else if (/geleia/gi.test(optionsRef.current.id))
          optionTextRef = "geleia-artesanal";
        else if (/palha/gi.test(optionsRef.current.id))
          optionTextRef = "palha-gourmet";
        else if (/copo/gi.test(optionsRef.current.id))
          optionTextRef = "copo-da-felicidade";
        else if (
          /pave/gi.test(optionsRef.current.id) &&
          /pote/gi.test(optionsRef.current.id)
        )
          optionTextRef = "pave-de-pote";
        if (
          /taça/gi.test(optionsRef.current.id) ||
          /taca/gi.test(optionsRef.current.id)
        )
          optionTextRef = "taça-recheada";
        if (/torta/gi.test(optionsRef.current.id))
          optionTextRef = "torta-gelada";
        if (/travessa/gi.test(optionsRef.current.id))
          optionTextRef = "travessa-recheada";
        const activeQuery = /\?q=/g.test(location.href)
          ? `${location.href.slice(location.href.indexOf("?q="))}`
          : "";
        // Preserve any pre-existing &Op-<suboption> suffix (e.g. from a
        // deep link) instead of overwriting it with the bare product slug.
        const activeOpSuffix = /&Op-/g.test(location.href)
          ? location.href.slice(location.href.indexOf("&Op-"))
          : "";
        history.pushState(
          {},
          "",
          `${activeQuery}?&${optionTextRef}${activeOpSuffix}`
        );
        if (activeOpSuffix) {
          setTimeout(() => {
            optionsRef.current
              ?.querySelectorAll<HTMLElement>(".opSubGroup")
              .forEach(group => applySubOptParam(group));
            if (optionsRef.current) {
              const size = sizeFromUrl() ?? "pequeno";
              activeSizeRef.current = size;
              optionsRef.current
                .querySelectorAll<HTMLInputElement>('input[type="radio"]')
                .forEach(radio =>
                  radio.setAttribute("aria-checked", String(radio.checked))
                );
              applySizeFilter(optionsRef.current, size);
              applyTablePrices(optionsRef.current, size, menuConfig);
            }
          }, 300);
        }
      }
    } catch (e) {
      console.error(
        `Error executing useEffect for optionsRef url adjustment:\n${
          (e as Error).message
        }`
      );
    }
  }, [optionsRef]);
  useEffect(() => {
    const optionsId = optionsRef.current?.id || "unidentified";
    return () => clearURLAfterModal(optionsId);
  }, []);
  useEffect(() => {
    if (!optionsRef.current) return;
    adjustIdentifiers(optionsRef.current);
  }, [shouldShowOptions]);
  useEffect(() => {
    const idRef = optionsRef.current?.id;
    const modalInterv = setInterval(() => {
      if (optionsRef.current?.open === false) {
        optionsRef.current.close();
        setOptions && setOptions(false);
        clearInterval(modalInterv);
      }
    }, 100);
    const clearAddInterv = setInterval(() => {
      if (idRef && !document.getElementById(idRef)) clearInterval(modalInterv);
    }, 60000);
    setTimeout(() => {
      if (idRef && !document.getElementById(idRef)) clearInterval(modalInterv);
      clearInterval(clearAddInterv);
    }, 300000);
    const handlePopState = (): void => {
      const idRef = optionsRef.current?.id || "dialog";
      optionsRef.current?.close();
      setOptions && setOptions(false);
      history.pushState(
        {},
        "",
        location.href
          .slice(
            0,
            /\?&/g.test(location.href)
              ? location.href.indexOf("?&")
              : location.href.length
          )
          .replace("/h?", "/html?")
      );
      const allDialogs: string[] = [];
      setTimeout(() => {
        document.querySelectorAll(idRef).forEach(ref => {
          if (ref.id !== "") allDialogs.push(`#${ref.id}`);
          else if (ref instanceof HTMLDialogElement) allDialogs.push("dialog");
          ref instanceof HTMLDialogElement && ref.close();
          setOptions && setOptions(false);
        });
        for (const ref of allDialogs) {
          const currentRef = document.querySelector(ref);
          if (currentRef instanceof HTMLDialogElement) {
            currentRef.close();
            currentRef.open = false;
            setOptions && setOptions(false);
          }
        }
        for (const ref of allDialogs) {
          const currentRef = document.querySelector(ref);
          if (currentRef instanceof HTMLDialogElement) {
            dispatchEvent(
              new MouseEvent("click", {
                bubbles: true,
                cancelable: true,
                clientX: innerWidth * 0.9,
                clientY: innerHeight * 0.5,
              })
            );
          }
        }
        document.querySelectorAll(".contDlg").forEach(contDlg => {
          createRoot(contDlg).unmount();
        });
        document.querySelectorAll(".contDlg").forEach(contDlg => {
          contDlg.remove();
        });
      }, 200);
    };
    addEventListener("popstate", handlePopState);
    return () => {
      removeEventListener("popstate", handlePopState);
      clearInterval(modalInterv);
    };
  }, [setOptions, shouldShowOptions]);
  return (
    <ErrorBoundary FallbackComponent={ProductOptionsDlgFallback}>
      {shouldShowOptions && (
        <dialog
          className={`modal-content ${styles['product-options__dialog']}`}
          ref={optionsRef}
          aria-labelledby={`heading-${options.map(option => option.opName).toString().replace("[", "").replace("]", "").replaceAll(",", "-").replaceAll(" ", "_")}`}
          aria-modal="true"
          onClick={click => {
            if (
              isClickOutside(click, optionsRef.current!).some(
                coord => coord === true
              )
            ) {
              setOptions && setOptions(!shouldShowOptions);
              if (optionsRef.current) {
                shouldShowOptions
                  ? optionsRef.current.showModal()
                  : optionsRef.current.close();
                try {
                  optionsRef.current.closest(".contDlg")?.remove() ||
                    optionsRef.current.remove();
                } catch (e) {
                  console.error(
                    `Error removing dialog container on outside click:\n${
                      (e as Error).message
                    }`
                  );
                }
              }
            }
          }}
          id={`unfilled-${options
            .map(option => option.opName)
            .toString()
            .replace("[", "")
            .replace("]", "")
            .replaceAll(",", "-")
            .replaceAll(" ", "_")}`}
        >
          <nav className={`menuOpNav fade-in ${styles['product-options__nav']}`}>
            <div className={`flNoW menuOpMainDiv ${styles['product-options__main']}`}>
              <h2
                className={`menuOpH ${styles['product-options__heading']}`}
                id={`heading-${options
                  .map(option => option.opName)
                  .toString()
                  .replace("[", "")
                  .replace("]", "")
                  .replaceAll(",", "-")
                  .replaceAll(" ", "_")}`}
              >
                <span className="menuOpHOptChunk">Opções — </span>
              </h2>
              <button
                className={`fade-in-mid btn btn-close ${styles['product-options__close']}`}
                onClick={() => {
                  setOptions && setOptions(!shouldShowOptions);
                  shouldShowOptions
                    ? optionsRef.current?.showModal()
                    : optionsRef.current?.close();
                }}
              ></button>
            </div>
            {subOptions.length > 0 && (
              <SuboptionsCont subOptions={subOptions} inpType={"radio"} />
            )}
            <menu ref={menuRef} className="menuOpMenu">
              <Spinner
                spinnerClass={`spinner-grow`}
                spinnerColor={`text-info`}
                message="Carregando cardápio..."
              />
            </menu>
          </nav>
        </dialog>
      )}
    </ErrorBoundary>
  );
}
