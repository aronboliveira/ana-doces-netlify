import { ASSET_PATHS } from "../config/assetPaths";
import { ErrorBoundary } from "react-error-boundary";
import Spinner from "../callers/Spinner";
import { useRef } from "react";
import { nullishDiv, nullishNav } from "src/declarations/types";
import TouchHint from "../interactives/TouchHint";
import { trackOutboundActivation } from "../telemetry/actions";

export default function Home(): JSX.Element {
  const productsRef = useRef<nullishNav>(null),
    tabRef = useRef<nullishDiv>(null),
    copyBtnsRef = useRef<nullishDiv>(null);
  return (
    <ErrorBoundary FallbackComponent={() => <></>}>
      <TouchHint />
      <div className="flNoWC" id="mainFirstDiv">
        <section className="sectMain" id="sectCardapio">
          <h1 id="headerLogo">
            <a
              href="https://www.instagram.com/anadoces_rj/"
              rel="external noopener noreferrer"
              target="_blank"
              title="Clique para acessar nosso Instagram!"
              onClick={event =>
                trackOutboundActivation("instagram", event.detail)
              }
            >
              <img
                id="logoHeader"
                src={ASSET_PATHS.img.logo}
                alt="Logo Ana Doces"
              />
            </a>
            <div className="tips">
              <span className="tip tipB">
                Dica: Clique nos produtos para acessar as opções
              </span>
              <span className="tip tipB">
                Entregas de pedidos às quintas, sextas, sábados e domingos.
                Produção com base em encomendas ou disponibilidade em estoque.
              </span>
            </div>
          </h1>
          <hr className="incrHr" />
          <nav id="productsRoot" ref={productsRef}>
            <Spinner
              spinnerClass={"spinner-grow"}
              spinnerColor={"text-info"}
              message="Carregando o cardápio..."
            />
          </nav>
          <hr className="incrHr" />
        </section>
        <section className="sectMain" id="sectTexto">
          <div id="rootTab" ref={tabRef}>
            <Spinner
              spinnerClass={"spinner-grow"}
              spinnerColor={"text-info"}
              message="Carregando a tabela..."
            />
          </div>
          <div className="form-control" id="divTotal">
            <strong className="spanMain" id="totalSpan">
              <span>Total: </span>
            </strong>
            <output id="total">&nbsp;R$ 0,00</output>
          </div>
          <div id="divBtns" ref={copyBtnsRef}>
            <Spinner
              spinnerClass={"spinner-grow"}
              spinnerColor={"text-info"}
              message="Carregando os botões de cópia..."
            />
          </div>
          <span id="btnsTip">
            *Clique nos botões de Copiar para poder colar a mensagem (formato
            padrão ou para o WhatsApp) e então entre em contato clicando no
            botão de Chame!
          </span>
        </section>
      </div>
    </ErrorBoundary>
  );
}
