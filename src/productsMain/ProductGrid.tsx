import { ProductGridProps } from "../declarations/interfaces";
import {
  Suspense,
  lazy,
  memo,
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  type TouchEvent as ReactTouchEvent,
} from "react";
import styles from "../styles/ProductGrid.module.scss";
import {
  elementNotFound,
  stringError,
  htmlElementNotFound,
} from "../handlersErrors";
import { nullishLi, nullishSpan } from "../declarations/types";
import { ProductOption } from "../declarations/classes";
import { ErrorBoundary } from "react-error-boundary";
import ErrorMessageComponent from "../errors/ErrorMessageComponent";
const ProductOptionsDlg = lazy(() => import("../productOptions/ProductOptionsDlg"));
import { syncAriaStates } from "../handlersCmn";
import { trackProductActivation } from "../telemetry/actions";
import type { TelemetryInput } from "../telemetry/contract";

const ProductGrid = memo(function ProductGrid(props: ProductGridProps): JSX.Element {
  const [shouldShowOptions, setOptions] = useState(false);
  // Per-item availability, ready for a future source of truth to drive it.
  const [isUnavailable, setIsUnavailable] = useState(props.unavailable ?? false);
  useEffect(() => {
    if (props.unavailable !== undefined) setIsUnavailable(props.unavailable);
  }, [props.unavailable]);
  const refLi = useRef<nullishLi>(null);
  const priceRef = useRef<nullishSpan>(null);
  const productId = useMemo(
    () =>
      `div-${props.name
        .replaceAll(/\s/g, "-")
        .replaceAll(/[êéèë]/g, "e")}__${props.id}`,
    [props.name, props.id]
  );
  const dialogOptions = useMemo(() => {
    if (props.options?.length) return props.options;
    // Products without sub-items still get a single add/remove row so their
    // units can reach the order table through the same dialog pattern.
    return [
      new ProductOption(
        props.name,
        String(props.price),
        props.detail ?? "",
        props.id
      ),
    ];
  }, [props.options, props.name, props.price, props.detail, props.id]);

  const priceText = useMemo(() => {
    if (!props.priceMax) return `R$ ${props.price}`;
    const min = String(props.price).split("–")[0]?.trim() ?? "";
    const max = props.priceMax.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return min ? `R$ ${min} – ${max}` : `R$ ${max}`;
  }, [props.price, props.priceMax]);
  const swipeStart = useRef<{ x: number; y: number; at: number } | null>(null);
  // A touch flick also synthesizes a click; swallow that one so the dialog
  // opened by the swipe isn't toggled straight back shut.
  const swipedRef = useRef(false);
  const trackActivation = useCallback(
    (inputMethod: TelemetryInput) => {
      trackProductActivation(props.name, inputMethod);
    },
    [props.name]
  );
  const handleClick = useCallback(
    (id: string, inputMethod: TelemetryInput = "pointer") => {
      if (swipedRef.current) {
        swipedRef.current = false;
        return;
      }
      // Compare ids directly: product names contain parentheses, em dashes and
      // accents that a RegExp would misparse, leaving dialogs unopenable.
      if (refLi.current && refLi.current.id === id) {
        if (!shouldShowOptions) trackActivation(inputMethod);
        setOptions(prev => !prev);
      }
    },
    [shouldShowOptions, trackActivation]
  );
  const isMobileView = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 600px)").matches;
  const onTouchStart = (event: ReactTouchEvent<HTMLLIElement>) => {
    swipeStart.current = null;
    if (!isMobileView()) return;
    const touch = event.touches[0];
    if (touch)
      swipeStart.current = {
        x: touch.clientX,
        y: touch.clientY,
        at: Date.now(),
      };
  };
  const onTouchEnd = (event: ReactTouchEvent<HTMLLIElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || !isMobileView()) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Date.now() - start.at;
    // Quick and mostly horizontal, right to left: same result as a tap.
    if (dx <= -48 && Math.abs(dy) <= 60 && elapsed <= 500) {
      swipedRef.current = true;
      if (!shouldShowOptions) trackActivation("swipe");
      setOptions(true);
      setTimeout(() => {
        swipedRef.current = false;
      }, 500);
    }
  };
  // console.log(props.subOptions ?? "none");
  useEffect(() => {
    setTimeout(() => {
      priceRef.current instanceof HTMLElement
        ? (priceRef.current.style.marginBottom = `2vh`)
        : console.error(
            `Error while trying to get Price Element id ${
              priceRef?.current ?? "UNIDENTIFIED"
            }`
          );
    }, 300);
    setTimeout(() => {
      try {
        if (!(refLi.current instanceof Element))
          throw elementNotFound(
            refLi.current,
            `Reference <li> for ${props.id || "unidentified"}`,
            ["Element"]
          );
        if (
          priceRef.current?.innerText !== "" &&
          (/invalidado/gi.test(priceRef.current!.innerText) ||
            /não/gi.test(priceRef.current!.innerText))
        ) {
          refLi.current.hidden = true;
        } else {
          if (
            priceRef.current?.innerText &&
            !/[0-9]/g.test(priceRef.current!.innerText)
          ) {
            console.warn(
              `Error reading price for element with invalid pricing: element id ${
                props.id || "unidentified"
              }`
            );
            if (priceRef.current?.innerText)
              throw stringError(priceRef.current.innerText, "/[0-9]/g");
            else
              throw htmlElementNotFound(
                priceRef.current,
                `Price element for product id ${props.id || "unidentified"}`,
                ["HTMLElement"]
              );
          } else {
            refLi.current.hidden = false;
          }
        }
      } catch (eH) {
        console.error(
          `Error hiding invalid priced element ${
            props.id || "Unidentified"
          }:\n${(eH as Error).message}`
        );
      }
    }, 200);
    syncAriaStates(refLi.current);
  }, [priceRef, props.id]);
  return (
    <ErrorBoundary
      FallbackComponent={() => (
        <ErrorMessageComponent
          message={`Erro carregando item para ${props.name ?? "indefinido"}`}
        />
      )}
    >
      <li
        ref={refLi}
        id={productId}
        className={`divProduct ${styles.product}`}
        role="button"
        tabIndex={0}
        onClick={event => {
          event.stopPropagation();
          handleClick(productId, event.detail === 0 ? "other" : "pointer");
        }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleClick(productId, "keyboard");
          }
        }}
        title={`Clique aqui para abrir o menu de opções para ${props.name}`}
      >
        {isUnavailable && (
          <small className={styles.product__unavailable} role="status">
            {props.unavailableText?.trim() || "Indisponível no momento"}
          </small>
        )}
        <div className={`divProductInfo ${styles['product__info']}`}>
          <h3 className={`divProductName ${styles['product__name']}`}>
            <strong>{`${props.name.slice(0, 1).toLocaleUpperCase()}${props.name
              .slice(1)
              .toLocaleLowerCase()}`}</strong>
          </h3>
          <div className={`divProductDetails ${styles['product__details']}`}>
            <small>{`${props.detail}`}</small>
            {props.footnote && (
              <small className={styles.product__footnote}>
                <i>{props.footnote}</i>
              </small>
            )}
          </div>
          <span
            className={`divProductPrice ${styles['product__price']}`}
            ref={priceRef}
          >{priceText}</span>
        </div>
        <div className={`divProductImg ${styles['product__image']}`}>
          <img
            className={`${styles["product__image--img"]}${
              isUnavailable ? ` ${styles["product__image--unavailable"]}` : ""
            }`}
            data-unavailable={isUnavailable}
            style={
              props.imagePosition
                ? { objectFit: "cover", objectPosition: props.imagePosition }
                : undefined
            }
            id={`img_${props.name.replaceAll(" ", "-").toLowerCase()}__${
              props.id
            }`}
            src={`${props.imgSrc}`}
            alt={`imagem_${props.name}`}
            decoding="async"
            loading="lazy"
          ></img>
        </div>
      </li>
      {shouldShowOptions && (
        <Suspense fallback={null}>
          <ProductOptionsDlg
            setOptions={setOptions}
            shouldShowOptions={shouldShowOptions}
            root={props.options?.at(0)?.root ?? undefined}
            options={dialogOptions}
            productId={String(props.id)}
            productName={props.name}
            subOptions={props.subOptions}
          />
        </Suspense>
      )}
    </ErrorBoundary>
  );
});

export default ProductGrid;
