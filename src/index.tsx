import { createRoot } from "react-dom/client";
import { htmlElementNotFound } from "./handlersErrors";
import AppProvider from "./routing/AppProvider";
import Header from "./interactives/Header";
import { watchLabels } from "./handlersCmn";
import { Provider } from "react-redux";
import { initializeTelemetry } from "./telemetry/client";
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

// Static config only; mutable app state lives in the Redux store.
export { basePath } from "./config/basePath";

function mountMain(): void {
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
      `Error mounting main root:\n${(e as Error).message}`
    );
  }
}

function addFooterNote(): void {
  if (document.getElementById("imagesNote")) return;
  const note = document.createElement("span");
  note.id = "imagesNote";
  note.className = "tip";
  note.innerText = "*imagens meramente ilustrativas";
  note.style.marginBottom = "3vh";

  const lastHr = Array.from(
    document.getElementById("sectCardapio")?.querySelectorAll("hr") ?? []
  ).at(-1);
  if (!(lastHr instanceof HTMLHRElement)) {
    document.getElementById("productsRoot")?.append(note);
    return;
  }
  lastHr.style.marginBottom = "calc(3vh + 0.35rem)";
  lastHr.insertAdjacentElement("afterend", note);
  if (note.previousElementSibling instanceof HTMLHRElement)
    note.style.marginLeft = "6%";
}

function mountHeader(): void {
  const header = document.querySelector("header");
  try {
    if (!(header instanceof HTMLElement))
      throw htmlElementNotFound(header, `validation of <header>`);
    createRoot(header).render(
      <Provider store={store}>
        <Header />
      </Provider>
    );
  } catch (e) {
    console.error(
      `Error mounting header:\n${(e as Error).message}`
    );
  }
}

mountMain();
// The menu is rendered asynchronously, so retry until its <hr> exists.
setTimeout(addFooterNote, 1000);
setTimeout(addFooterNote, 2500);
mountHeader();
watchLabels();
initializeTelemetry();
