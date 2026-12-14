import { useEffect, type RefObject } from "react";
import {
  TELEMETRY_LIMITS,
  telemetryProductId,
  type TelemetryModal,
} from "./contract";
import { trackTelemetry } from "./client";

/** Measures the actual dialog lifecycle once, regardless of whether it closes
 * through Escape, backdrop, a button, navigation or React unmount. */
export default function useDialogTelemetry(
  dialogRef: RefObject<HTMLDialogElement | null>,
  modalId: TelemetryModal,
  productName?: string,
): void {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const itemId = productName ? telemetryProductId(productName) : undefined;
    const startedAt = Date.now();
    let closed = false;
    trackTelemetry({
      type: "modal_opened",
      modalId,
      ...(itemId ? { itemId } : {}),
    });

    const close = () => {
      if (closed) return;
      closed = true;
      trackTelemetry({
        type: "modal_closed",
        modalId,
        ...(itemId ? { itemId } : {}),
        durationMs: Math.min(
          Math.max(0, Date.now() - startedAt),
          TELEMETRY_LIMITS.maxDurationMs,
        ),
      });
    };
    dialog.addEventListener("close", close);
    return () => {
      dialog.removeEventListener("close", close);
      close();
    };
  }, [dialogRef, modalId, productName]);
}
