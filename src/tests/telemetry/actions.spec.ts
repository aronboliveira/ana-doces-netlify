import {
  trackElementActivation,
  trackOutboundActivation,
} from "src/telemetry/actions";
import { flushTelemetryNow, trackTelemetry } from "src/telemetry/client";

jest.mock("src/telemetry/client", () => ({
  trackTelemetry: jest.fn(),
  flushTelemetryNow: jest.fn(),
}));

const trackTelemetryMock = trackTelemetry as jest.Mock;
const flushMock = flushTelemetryNow as jest.Mock;

describe("contagem de ativações", () => {
  beforeEach(() => jest.clearAllMocks());

  test("clique no contato conta e envia antes da próxima janela", () => {
    trackOutboundActivation("whatsapp", 1);

    expect(trackTelemetryMock).toHaveBeenCalledWith({
      type: "element_activated",
      target: "whatsapp",
      inputMethod: "pointer",
    });
    expect(flushMock).toHaveBeenCalledTimes(1);
  });

  test("toque por teclado é registrado como teclado", () => {
    trackOutboundActivation("instagram", 0);

    expect(trackTelemetryMock).toHaveBeenCalledWith({
      type: "element_activated",
      target: "instagram",
      inputMethod: "keyboard",
    });
    expect(flushMock).toHaveBeenCalledTimes(1);
  });

  test("ações internas continuam no lote de 30 s, sem envio imediato", () => {
    trackElementActivation("copy-order", 1);

    expect(trackTelemetryMock).toHaveBeenCalledWith({
      type: "element_activated",
      target: "copy-order",
      inputMethod: "pointer",
    });
    expect(flushMock).not.toHaveBeenCalled();
  });
});
