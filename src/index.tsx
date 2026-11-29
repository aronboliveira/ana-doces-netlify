import { createRoot } from "react-dom/client";
import { htmlElementNotFound } from "./handlersErrors";
import AppProvider from "./routing/AppProvider";
import Header from "./interactives/Header";
import { watchLabels } from "./handlersCmn";
import { Provider } from "react-redux";
import {
  INDEX_ROOT_KEYS,
  getRoot,
  registerRoot,
  store,
} from "./config/store";
import "./styles/gStyle.scss";
import "./styles/style.scss";
import "./styles/fonts.scss";
import "./styles/styleFix.scss";

// basePath is static configuration; the mutable globals (mainItems, pathInfo,
// root handles, roots registry) now live in the Redux store (src/config/store.ts).
export const basePath = location.pathname;

(async () => {
  const mainEl = document.querySelector("main");
  try {
    if (!(mainEl instanceof HTMLElement))
      throw htmlElementNotFound(mainEl, `validation of <main>`, [
        "HTMLElement",
      ]);
    let mainRoot = getRoot(INDEX_ROOT_KEYS.main);
    if (!mainRoot) {
      mainRoot = createRoot(mainEl);
      registerRoot(INDEX_ROOT_KEYS.main, mainRoot);
    }
    mainRoot.render(<AppProvider />);
  } catch (e) {
    console.error(
      `Error executing attempt to create Main Root:\n${(e as Error).message}`
    );
  }
})()
  .then(() => {
    const footerNoteAttempt = () => {
      try {
        if (!document.querySelector("menu")?.querySelector("li"))
          throw new Error(`No List items found for main menu`);
        const noteSpan = Object.assign(document.createElement("span"), {
          id: `imagesNote`,
          innerText: `*imagens meramente ilustrativas`,
        });
        noteSpan.classList.add(`tip`);
        noteSpan.style.marginBottom = `3vh`;
        const targHr = Array.from(
          document.getElementById("sectCardapio")?.querySelectorAll("hr") ?? []
        ).at(-1);
        if (!(targHr instanceof HTMLHRElement)) {
          console.warn(`Error on validation of Target HR`);
          document.getElementById("productsRoot")?.append(noteSpan);
          setTimeout(() => {
            try {
              const lastHr = Array.from(
                document
                  .getElementById("sectCardapio")
                  ?.querySelectorAll("hr") ?? []
              ).at(-1);
              if (!lastHr) {
                console.warn(`Failed to replace image notes`);
                return;
              }
              if (
                !(lastHr.nextElementSibling?.id === "imagesNote") &&
                lastHr.previousElementSibling?.id === "imagesNote"
              ) {
                const replaceNote = lastHr.previousElementSibling!.cloneNode();
                lastHr.remove();
                replaceNote instanceof Element &&
                  lastHr.insertAdjacentElement("afterend", replaceNote);
              }
            } catch (e) {
              console.error(`Error:${(e as Error).message}`);
            }
          }, 1000);
        } else {
          targHr.style.marginBottom = `calc(3vh + 0.35rem)`;
          targHr.insertAdjacentElement("afterend", noteSpan);
          if (noteSpan.previousElementSibling instanceof HTMLHRElement)
            noteSpan.style.marginLeft = `6%`;
        }
      } catch (e) {
        setTimeout(() => {
          !document.getElementById("imagesNote") &&
            console.error(
              `Error executing footerNoteAttempt:\n${(e as Error).message}`
            );
        }, 5000);
      }
    };
    footerNoteAttempt();
    setTimeout(() => {
      !document.getElementById("imagesNote") && footerNoteAttempt();
    }, 1000);
  })
  .catch(err => console.warn(err));

try {
  const header = document.querySelector("header");
  if (!(header instanceof HTMLElement))
    throw htmlElementNotFound(header, `validation of <header>`);
  createRoot(header).render(
    <Provider store={store}>
      <Header />
    </Provider>
  );
} catch (e) {
  console.error(
    `Error rendering elements for Header:\n${(e as Error).message}`
  );
}
watchLabels();
