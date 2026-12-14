import { useEffect, useRef, useState } from "react";
import {
  setTelemetryPreferences,
  TELEMETRY_CATEGORIES,
  type TelemetryCategory,
  type TelemetryCategoryPreferences,
} from "./consent";
import styles from "../styles/TelemetryConsent.module.scss";

const LABELS: Record<
  TelemetryCategory,
  Readonly<{ title: string; description: string }>
> = {
  visits: {
    title: "Contagem anônima de visitas",
    description:
      "Conta cada visita permitida uma vez nesta aba, sem registrar IP, nome ou aparelho.",
  },
  interactions: {
    title: "Interações com o cardápio",
    description:
      "Conta produtos e botões acionados e pesquisas realizadas, sem guardar o texto pesquisado.",
  },
  scroll: {
    title: "Partes da página visualizadas",
    description:
      "Registra apenas marcos de rolagem de 25%, 50%, 75%, 90% e 100%, nunca a posição contínua.",
  },
  modals: {
    title: "Abertura e tempo de janelas",
    description:
      "Conta a abertura de janelas de produtos e informações e quanto tempo ficaram abertas.",
  },
};

type Props = Readonly<{
  initial: TelemetryCategoryPreferences;
  onClose: () => void;
}>;

export default function TelemetryPreferencesDialog({
  initial,
  onClose,
}: Props): JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const masterRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<TelemetryCategoryPreferences>({
    ...initial,
  });
  const all = TELEMETRY_CATEGORIES.every(category => draft[category]);
  const some = TELEMETRY_CATEGORIES.some(category => draft[category]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);
  useEffect(() => {
    if (masterRef.current) masterRef.current.indeterminate = some && !all;
  }, [some, all]);

  const setAll = () => {
    const enabled = !all;
    setDraft({
      visits: enabled,
      interactions: enabled,
      scroll: enabled,
      modals: enabled,
    });
  };
  const save = () => {
    setTelemetryPreferences(draft);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.preferencesDialog}
      aria-labelledby="telemetry-preferences-title"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
    >
      <form
        onSubmit={event => {
          event.preventDefault();
          save();
        }}
      >
        <button
          type="button"
          className={styles.dialogClose}
          aria-label="Fechar escolha de dados"
          onClick={onClose}
          autoFocus
        >
          <span aria-hidden="true">×</span>
        </button>
        <h2 id="telemetry-preferences-title">
          Escolher estatísticas anônimas
        </h2>
        <p>
          Os dados são anônimos e não identificam você. Ative somente as
          categorias que deseja permitir.
        </p>
        <label className={`${styles.switchRow} ${styles.masterSwitch}`}>
          <span>
            <strong>Permitir todas as categorias</strong>
            <small>Ative ou desative todas de uma só vez.</small>
          </span>
          <input
            ref={masterRef}
            type="checkbox"
            role="switch"
            checked={all}
            onChange={setAll}
          />
        </label>
        <div className={styles.categoryList}>
          {TELEMETRY_CATEGORIES.map(category => (
            <label className={styles.switchRow} key={category}>
              <span>
                <strong>{LABELS[category].title}</strong>
                <small>{LABELS[category].description}</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={draft[category]}
                onChange={() =>
                  setDraft(previous => ({
                    ...previous,
                    [category]: !previous[category],
                  }))
                }
              />
            </label>
          ))}
        </div>
        <div className={styles.dialogActions}>
          <button type="button" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit">Salvar escolhas</button>
        </div>
      </form>
    </dialog>
  );
}
