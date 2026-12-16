import { useEffect, useState } from "react";
import styles from "../styles/TouchHint.module.scss";

type Phase = "grow" | "shrink" | "gone";

/** Short-lived bottom-left hint: grows on mount, then shrinks after five
 * seconds or as soon as the user touches/clicks it. */
export default function TouchHint(): JSX.Element | null {
  const [phase, setPhase] = useState<Phase>("grow");

  useEffect(() => {
    const timer = setTimeout(() => setPhase("shrink"), 5000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (phase !== "shrink") return;
    const timer = setTimeout(() => setPhase("gone"), 350);
    return () => clearTimeout(timer);
  }, [phase]);

  if (phase === "gone") return null;
  const dismiss = () => setPhase("shrink");
  return (
    <div
      className={`touch-hint ${styles["touch-hint"]} ${
        phase === "shrink"
          ? `touch-hint--shrink ${styles["touch-hint--shrink"]}`
          : ""
      }`}
      role="status"
      aria-label="Dica para abrir as opções"
      onClick={dismiss}
      onTouchStart={dismiss}
    >
      Toque ou clique nos cartões para acessar as opções!
    </div>
  );
}
