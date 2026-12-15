import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { telemetryBrowserEnabled } from "../config/telemetry";
import {
  getTelemetryConsent,
  getTelemetryConsentServerSnapshot,
  getTelemetryPreferences,
  getTelemetryPreferencesServerSnapshot,
  initializeTelemetryConsent,
  setTelemetryConsent,
  subscribeTelemetryConsent,
} from "./consent";
import TelemetryPreferencesDialog from "./TelemetryPreferencesDialog";
import styles from "../styles/TelemetryConsent.module.scss";

export function useTelemetryConsent() {
  return useSyncExternalStore(
    subscribeTelemetryConsent,
    getTelemetryConsent,
    getTelemetryConsentServerSnapshot,
  );
}

export function useTelemetryPreferences() {
  return useSyncExternalStore(
    subscribeTelemetryConsent,
    getTelemetryPreferences,
    getTelemetryPreferencesServerSnapshot,
  );
}

/** Non-modal opt-in strip plus an always-available privacy control. No focus
 * is stolen and closing the strip never counts as consent or rejection. */
export default function TelemetryConsent(): JSX.Element | null {
  const preferences = useTelemetryPreferences();
  const consent = preferences.status;
  const [showDetails, setShowDetails] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [height, setHeight] = useState(0);
  const [privacySettled, setPrivacySettled] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const privacyButtonRef = useRef<HTMLButtonElement>(null);
  const visible = !dismissed && (consent === "unknown" || showDetails);

  useEffect(() => initializeTelemetryConsent(), []);
  useEffect(() => {
    if (consent === "unknown") setDismissed(false);
  }, [consent]);
  useEffect(() => {
    const panel = panelRef.current;
    if (!visible || !panel) {
      setHeight(0);
      return;
    }
    const updateHeight = () => setHeight(panel.getBoundingClientRect().height);
    updateHeight();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [visible, showDetails]);
  // Expose the strip height so other fixed elements (the touch hint) can sit
  // above it instead of being covered by the consent bar.
  useEffect(() => {
    const root = document.documentElement;
    if (visible) root.style.setProperty("--consent-strip-h", `${height}px`);
    else root.style.removeProperty("--consent-strip-h");
    return () => {
      root.style.removeProperty("--consent-strip-h");
    };
  }, [visible, height]);
  // The privacy button mounts at opacity 1 via @starting-style and holds it
  // for 3s before fading to 0.25. Clear the transition delay after that hold
  // plus fade so hover/focus-out goes back to 0.25 in 0.5s.
  useEffect(() => {
    if (visible) {
      setPrivacySettled(false);
      return;
    }
    const timer = window.setTimeout(() => setPrivacySettled(true), 3500);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!telemetryBrowserEnabled) return null;

  const choose = (next: "granted" | "denied") => {
    setTelemetryConsent(next);
    setShowDetails(false);
    setDismissed(false);
    privacyButtonRef.current?.focus();
  };
  const close = () => {
    setShowDetails(false);
    setDismissed(true);
    privacyButtonRef.current?.focus();
  };

  return (
    <>
      <div
        aria-hidden="true"
        className={styles.spacer}
        style={{ blockSize: visible ? height : 0 }}
      />
      {!visible && (
        <button
          ref={privacyButtonRef}
          type="button"
          className={`${styles.privacyButton}${
            privacySettled ? ` ${styles.privacyButtonSettled}` : ""
          }`}
          data-settled={privacySettled ? "true" : undefined}
          onClick={() => {
            setDismissed(false);
            setShowDetails(true);
          }}
        >
          Privacidade
        </button>
      )}
      {visible && (
        <section
          ref={panelRef}
          className={styles.strip}
          aria-labelledby="telemetry-consent-title"
        >
          <div className={styles.inner}>
            <button
              type="button"
              className={styles.preferencesButton}
              onClick={() => setShowPreferences(true)}
            >
              Escolher dados
            </button>
            <h2 id="telemetry-consent-title">
              Estatísticas anônimas de uso
            </h2>
            <p>
              <strong>
                Os dados coletados são anônimos: eles não identificam você
                pessoalmente.
              </strong>
            </p>
            <details className={styles.details}>
              <summary>Saiba mais sobre privacidade</summary>
              <div>
                <p>
                  Usamos somente um código aleatório desta visita para agrupar
                  os eventos, sem vinculá-los ao seu nome ou aparelho.
                </p>
                <p>
                  Podemos coletar como você usa este cardápio — botões
                  acionados, partes da página visualizadas e abertura de janelas
                  — para melhorar o site. A escolha é opcional.
                </p>
                <p>
                  Se você permitir, criaremos um código aleatório válido apenas
                  nesta aba. Não enviamos nome, contato, textos digitados,
                  termos de pesquisa, endereço completo da página nem endereço
                  IP para os dados de estatísticas.
                </p>
                <p>
                  Os eventos incluem interações com produtos e canais de
                  contato, marcos de rolagem, pesquisas realizadas (sem o texto
                  pesquisado), abertura de janelas e seu tempo de permanência.
                  Os dados são enviados em pequenos lotes e agrupados por um
                  identificador de sessão, não por sua identidade civil.
                </p>
                <p>
                  Sua escolha fica no armazenamento local do navegador. O código
                  de sessão só é criado após a permissão e fica no armazenamento
                  desta aba. Os lotes brutos são mantidos por até 30 dias e os
                  relatórios apresentam totais agregados.
                </p>
                <p>
                  A Netlify, responsável pela hospedagem, pode processar dados
                  técnicos de conexão, como endereço IP, para entregar e
                  proteger o site. Esses dados de conexão não são incluídos pela
                  Ana Doces nos eventos de estatísticas.
                </p>
                <p>
                  Você pode mudar sua escolha em <strong>Privacidade</strong>.
                  Revogar interrompe novas coletas e apaga eventos ainda não
                  enviados; dados já transmitidos seguem o prazo de retenção.
                  Para dúvidas ou para exercer direitos de privacidade, fale com
                  a Ana Doces pelo{" "}
                  <a
                    href="https://www.instagram.com/anadoces_rj/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Instagram
                  </a>
                  .
                </p>
              </div>
            </details>
            <div className={styles.actions}>
              <button type="button" onClick={() => choose("denied")}>
                Não permitir
              </button>
              <button type="button" onClick={() => choose("granted")}>
                Permitir estatísticas
              </button>
              {consent !== "unknown" && (
                <button type="button" onClick={close}>
                  Fechar
                </button>
              )}
              {consent === "unknown" && (
                <button type="button" onClick={close}>
                  Fechar sem escolher
                </button>
              )}
            </div>
          </div>
        </section>
      )}
      {showPreferences && (
        <TelemetryPreferencesDialog
          initial={preferences.categories}
          onClose={() => setShowPreferences(false)}
        />
      )}
    </>
  );
}