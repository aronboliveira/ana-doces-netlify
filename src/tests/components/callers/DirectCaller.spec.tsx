import { render, fireEvent, waitFor } from "@testing-library/react";
import DirectCaller from "src/callers/DirectCaller";
import { whatsappLink } from "src/config/contactLinks";
import { trackOutboundActivation } from "src/telemetry/actions";
import * as handlersCmn from "../../../handlersCmn";
// capitalizeFirstLetter/normalizeSpacing are called directly while
// DirectCaller constructs its own JSX (button/anchor ids), not inside
// an effect -- a bare automock's `undefined` return crashes those
// during render before any test gets to run. Keep the real
// implementations for those two, mock the rest.
jest.mock("../../../handlersCmn", () => ({
  ...jest.requireActual("../../../handlersCmn"),
  concatProducts: jest.fn(),
  switchAlertOp: jest.fn(),
  syncAriaStates: jest.fn(),
}));
jest.mock("../../../handlersErrors");
jest.mock("src/telemetry/actions", () => ({
  trackOutboundActivation: jest.fn(),
}));
describe("DirectCaller Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    document.body.innerHTML = `
      <div id="total">R$ 100,00</div>
      <span id="copyAlert"></span>
    `;
    Object.assign(window, { open: jest.fn() });
  });
  test("renders without crashing", () => {
    const { getByText } = render(
      <DirectCaller
        innerTextL="Chame no Whatsapp!"
        href="https://example.com"
        target="_blank"
        rel="noopener noreferrer"
        color="#fff"
        ComponentCase="whatsapp"
      />
    );
    expect(getByText("Chame no Whatsapp!")).toBeInTheDocument();
  });
  test("handles button click and copies message", async () => {
    const concatProductsMock = handlersCmn.concatProducts;
    const switchAlertOpMock = handlersCmn.switchAlertOp;
    (concatProductsMock as any).mockReturnValue("Mocked WhatsApp Message");
    const writeTextMock = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });
    const { getByRole } = render(
      <DirectCaller
        innerTextL="Chame no Whatsapp!"
        href="https://example.com"
        target="_blank"
        rel="noopener noreferrer"
        color="#fff"
        ComponentCase="whatsapp"
      />
    );
    const button = getByRole("button");
    fireEvent.click(button);
    expect(concatProductsMock).toHaveBeenCalled();
    expect(writeTextMock).toHaveBeenCalledWith("Mocked WhatsApp Message");
    // switchAlertOp fires from the writeText promise's .then(), a
    // microtask that hasn't resolved yet right after fireEvent.click.
    await waitFor(() => expect(switchAlertOpMock).toHaveBeenCalled());
    expect(window.open).toHaveBeenCalled();
  });
  test("handles anchor click and copies message", async () => {
    const concatProductsMock = handlersCmn.concatProducts;
    const switchAlertOpMock = handlersCmn.switchAlertOp;
    (concatProductsMock as any).mockReturnValue("Mocked WhatsApp Message");
    const writeTextMock = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });
    const { getByText } = render(
      <DirectCaller
        innerTextL="Chame no Whatsapp!"
        href="https://example.com"
        target="_blank"
        rel="noopener noreferrer"
        color="#fff"
        ComponentCase="whatsapp"
      />
    );
    fireEvent.click(getByText("Chame no Whatsapp!"));
    expect(concatProductsMock).toHaveBeenCalled();
    expect(writeTextMock).toHaveBeenCalledWith("Mocked WhatsApp Message");
    await waitFor(() => expect(switchAlertOpMock).toHaveBeenCalled());
    expect(window.open).toHaveBeenCalled();
  });
  test("counts one WhatsApp tap and opens the official chat link", () => {
    (handlersCmn.concatProducts as any).mockReturnValue(
      "Mocked WhatsApp Message"
    );
    Object.assign(navigator, {
      clipboard: { writeText: jest.fn().mockResolvedValue(undefined) },
    });
    const { getByText } = render(
      <DirectCaller
        innerTextL="Chame no Whatsapp!"
        href="https://example.com"
        target="_blank"
        rel="noopener noreferrer"
        color="#fff"
        ComponentCase="whatsapp"
      />
    );
    fireEvent.click(getByText("Chame no Whatsapp!"));

    expect(trackOutboundActivation).toHaveBeenCalledTimes(1);
    expect(trackOutboundActivation).toHaveBeenCalledWith(
      "whatsapp",
      expect.any(Number)
    );
    expect(window.open).toHaveBeenCalledTimes(1);
    expect((window.open as jest.Mock).mock.calls[0][0]).toBe(
      whatsappLink("Mocked WhatsApp Message")
    );
  });
  test("handles missing total element gracefully", () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
    document.getElementById("total")?.remove();
    const { getByRole } = render(
      <DirectCaller
        innerTextL="Chame no Whatsapp!"
        href="https://example.com"
        target="_blank"
        rel="noopener noreferrer"
        color="#fff"
        ComponentCase="whatsapp"
      />
    );
    fireEvent.click(getByRole("button"));
    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});
