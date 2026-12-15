import { useEffect, useRef } from "react";
import { nullishDlg } from "../declarations/types";
import { isClickOutside } from "../handlersCmn";
import { useAppSelector } from "../config/reduxHooks";
import styles from "../styles/MaintenanceModal.module.scss";
import useDialogTelemetry from "../telemetry/useDialogTelemetry";
import { trackOutboundActivation } from "../telemetry/actions";
import {
  INSTAGRAM_URL,
  whatsappLink,
  WHATSAPP_MAINTENANCE_HELLO,
} from "../config/contactLinks";

interface MaintenanceModalProps {
  onDismiss: () => void;
}

export default function MaintenanceModal({
  onDismiss,
}: MaintenanceModalProps): JSX.Element {
  const dialogRef = useRef<nullishDlg>(null);
  useDialogTelemetry(dialogRef, "maintenance");
  const maintenanceMode = useAppSelector(
    state => state.systemConfig.maintenanceMode
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement as HTMLElement;
    dialog.showModal?.();
    dialog.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onDismiss();
        return;
      }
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
  }, [onDismiss]);

  // Feature flag off: render nothing (no dialog, no ::backdrop cover).
  if (!maintenanceMode) return <></>;

  return (
    <dialog
      className={styles["maintenance-modal__dialog"]}
      ref={dialogRef}
      aria-labelledby="maintenance-modal-title"
      aria-modal="true"
      onClick={(click) => {
        if (
          dialogRef.current &&
          isClickOutside(click, dialogRef.current).some(
            (coord) => coord === true
          )
        ) {
          onDismiss();
        }
      }}
    >
      <article className={styles["maintenance-modal__content"]}>
        <button
          className={styles["maintenance-modal__x-btn"]}
          onClick={onDismiss}
          aria-label="Fechar"
        >
          ×
        </button>
        <h2
          id="maintenance-modal-title"
          className={styles["maintenance-modal__heading"]}
        >
          Cardápio em manutenção
        </h2>
        <p className={styles["maintenance-modal__body"]}>
          Estamos atualizando nosso cardápio digital: os preços estão sendo
          revisados e alguns itens sairão de linha em breve.
        </p>
        <p className={styles["maintenance-modal__body"]}>
          Para encomendas ou dúvidas, fale direto com a gente pelo WhatsApp ou
          pelo Instagram:
        </p>
        <nav className={styles["maintenance-modal__links"]}>
          <a
            href={whatsappLink(WHATSAPP_MAINTENANCE_HELLO)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles["maintenance-modal__link"]} ${styles["maintenance-modal__link--whatsapp"]}`}
            aria-label="Contato via WhatsApp"
            onClick={event =>
              trackOutboundActivation("whatsapp", event.detail)
            }
          >
            WhatsApp
          </a>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles["maintenance-modal__link"]} ${styles["maintenance-modal__link--instagram"]}`}
            aria-label="Contato via Instagram"
            onClick={event =>
              trackOutboundActivation("instagram", event.detail)
            }
          >
            Instagram
          </a>
        </nav>
      </article>
    </dialog>
  );
}
