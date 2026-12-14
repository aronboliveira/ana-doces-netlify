import SearchIcon from "../icons/SearchIcon";
import {
  FormEvent,
  useEffect,
  useRef,
  useState,
  useDeferredValue,
  useCallback,
  useTransition,
  memo,
} from "react";
import { nullishDiv, nullishInp } from "../declarations/types";
import { htmlElementNotFound } from "../handlersErrors";
import {
  capitalizeFirstLetter,
  handleSearchFilter,
  normalizeSpacing,
  textTransformPascal,
} from "../handlersCmn";
import { SearchBarProps } from "../declarations/interfaces";
import styles from "../styles/SearchBar.module.scss";
import { trackTelemetry } from "../telemetry/client";

function SearchBar(props: SearchBarProps): JSX.Element {
  const searchRef = useRef<nullishDiv>(null);
  const searchInpRef = useRef<nullishInp>(null);
  const [searchValue, setSearchValue] = useState("");
  const [isPending, startTransition] = useTransition();
  const deferredValue = useDeferredValue(searchValue);
  const [showPending, setShowPending] = useState(false);
  const lastSpinAt = useRef(0);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchTelemetryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startSpinner = useCallback(() => {
    const now = Date.now();
    // Throttle: a re-render while the 1s animation runs must not restart it.
    if (now - lastSpinAt.current < 1000) return;
    lastSpinAt.current = now;
    setShowPending(true);
    if (pendingTimer.current) clearTimeout(pendingTimer.current);
    // Leave it in the DOM for double the animation time before removing it.
    pendingTimer.current = setTimeout(() => setShowPending(false), 2000);
  }, []);

  useEffect(() => {
    if (isPending) startSpinner();
  }, [isPending, startSpinner]);

  useEffect(
    () => () => {
      if (pendingTimer.current) clearTimeout(pendingTimer.current);
      if (searchTelemetryTimer.current)
        clearTimeout(searchTelemetryTimer.current);
    },
    []
  );
  const runSearchFilter = useCallback((value: string) => {
    const input = searchInpRef.current;
    if (input instanceof HTMLInputElement) {
      handleSearchFilter(
        input,
        input.closest("menu") ||
          input.closest("ul") ||
          input.closest("ol") ||
          input.closest("dl"),
        value,
        "li"
      );
    }
  }, []);
  useEffect(() => {
    try {
      if (!(searchRef.current instanceof HTMLElement))
        throw htmlElementNotFound(
          searchRef.current,
          `validation of Search Element Reference`
        );
      if (searchRef.current.parentElement) {
        const numSearchs = searchRef.current.parentElement.querySelectorAll(
          'input[type="search"]'
        ).length;
        const tempSearch = `${numSearchs}${
          capitalizeFirstLetter(searchRef.current.parentElement.id) ||
          capitalizeFirstLetter(
            normalizeSpacing(
              searchRef.current.parentElement!.classList.toString()
            )
          ) ||
          textTransformPascal(searchRef.current.parentElement!.tagName)
        }${
          document.querySelectorAll(
            `${searchRef.current.parentElement!.tagName.toLowerCase()}`
          ).length
        }`;
        if (searchRef.current.id === "")
          searchRef.current.id = `searchBarDiv${tempSearch}`;
        if (!(searchInpRef.current instanceof HTMLElement))
          throw htmlElementNotFound(
            searchInpRef.current,
            `validation of Search Bar Input Reference`
          );
        if (searchInpRef.current.id === "")
          searchInpRef.current.id = `searchBarInp${tempSearch}`;
      }
    } catch (e) {
      console.error(
        `Error executing useEffect for SearchBar:\n${(e as Error).message}`
      );
    }
  }, [searchInpRef]);
  useEffect(() => {
    try {
      if (
        !(
          searchInpRef.current instanceof HTMLInputElement &&
          (searchInpRef.current.type === "search" ||
            searchInpRef.current.type === "text")
        )
      )
        throw htmlElementNotFound(
          searchInpRef.current,
          `validation of Search Input Reference`,
          ['<input type="search"> || <input type="text">']
        );
      let queryRef = location.href.indexOf("?q=");
      if (queryRef > 0) queryRef = queryRef + 3;
      if (
        searchInpRef.current ===
          document.querySelector('input[type="search"]') ||
        searchInpRef.current ===
          document.querySelector('input[id*="searchBarInp"]')
      ) {
        searchInpRef.current.value = location.href.slice(queryRef);
        if (searchInpRef.current.value.match(/\?/g))
          searchInpRef.current.value = searchInpRef.current.value.slice(
            0,
            searchInpRef.current.value.indexOf("?")
          );
        if (
          searchInpRef.current.value === "?" ||
          searchInpRef.current.value === "l"
        )
          searchInpRef.current.value = "";
        setTimeout(() => {
          searchInpRef.current && runSearchFilter(searchInpRef.current.value);
        }, 1000);
      }
    } catch (e) {
      console.error(
        `Error executing useEffect for searchInpRef:\n${(e as Error).message}`
      );
    }
  }, [searchInpRef]);
  const handleChange = useCallback((ev: FormEvent<HTMLElement>) => {
    try {
      if (
        !(
          ev.currentTarget instanceof HTMLElement &&
          ev.currentTarget instanceof HTMLInputElement
        )
      ) {
        if (ev.currentTarget instanceof HTMLElement)
          throw htmlElementNotFound(
            ev.currentTarget,
            `validation of Event Target`,
            ["HTMLInputElement"]
          );
        else throw new Error(`Error validating Event Target instance`);
      }
      setSearchValue(ev.currentTarget.value);
      startSpinner();
      if (props.searchParams && props.setSearchParams && props.navigate) {
        const params = new URLSearchParams(location.search);
        ev.currentTarget.value !== ""
          ? params.set("q", ev.currentTarget.value)
          : params.delete("q");
        // Keep typing responsive: the router/URL update is non-urgent.
        const setParams = props.setSearchParams;
        startTransition(() => setParams(params));
        const qParams = `?${params.toString()}`;
        history.pushState({}, "", `${location.pathname}${qParams}`);
        if (location.href.endsWith("?"))
          history.pushState(
            {},
            "",
            `${location.pathname.slice(0, location.href.indexOf("?"))}`
          );
      }
      if (searchTelemetryTimer.current)
        clearTimeout(searchTelemetryTimer.current);
      if (ev.currentTarget.value.trim()) {
        searchTelemetryTimer.current = setTimeout(() => {
          trackTelemetry({
            type: "element_activated",
            target: "search",
            inputMethod: "keyboard",
          });
          searchTelemetryTimer.current = null;
        }, 1000);
      }
    } catch (e) {
      ev.currentTarget instanceof Element
        ? console.error(
            `Error executing callback triggered by ${ev.type} during ${
              ev.timeStamp
            } for ${
              ev.currentTarget?.id ||
              ev.currentTarget.classList.toString() ||
              ev.currentTarget.tagName
            }:${(e as Error).message}`
          )
        : console.error(
            `Error executing callback triggered by ${ev.type} during ${
              ev.timeStamp
            } for ${ev.currentTarget}:${(e as Error).message}`
          );
    }
  }, [props.searchParams, props.setSearchParams, props.navigate, startSpinner]);
  useEffect(() => {
    runSearchFilter(deferredValue);
  }, [deferredValue, runSearchFilter]);
  useEffect(() => {
    if (
      !/\?q=/g.test(location.href) &&
      document.querySelector(".searchBarInp") instanceof HTMLInputElement
    )
      (document.querySelector(".searchBarInp") as HTMLInputElement).value = "";
  }, []);
  return (
    <div className={styles["search-bar__wrapper"]}>
      <div
        className={`form-control searchBarDiv ${styles["search-bar__container"]}`}
        ref={searchRef}
      >
        <input
          className={`searchBarInp ${styles["search-bar__input"]}`}
          type="search"
          ref={searchInpRef}
          aria-label="Buscar produtos"
          onInput={ev => {
            handleChange(ev);
          }}
          onChange={ev => {
            handleChange(ev);
          }}
        />
        <SearchIcon />
      </div>
      {showPending && (
        <span
          className={styles["search-bar__pending"]}
          role="status"
          aria-label="Carregando..."
        />
      )}
    </div>
  );
}

export default memo(SearchBar);
