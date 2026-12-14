import { render } from "@testing-library/react";
import { useRef } from "react";
import useDialogTelemetry from "src/telemetry/useDialogTelemetry";
import { trackTelemetry } from "src/telemetry/client";

jest.mock("src/telemetry/client", () => ({ trackTelemetry: jest.fn() }));
const trackMock = jest.mocked(trackTelemetry);

function ProductDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useDialogTelemetry(ref, "product-options", "Brownie Recheado");
  return <dialog ref={ref} data-testid="dialog" />;
}

describe("useDialogTelemetry", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    trackMock.mockClear();
  });
  afterEach(() => jest.useRealTimers());

  test("records one open and one close with duration and approved product ID", () => {
    const rendered = render(<ProductDialog />);
    expect(trackMock).toHaveBeenCalledWith({
      type: "modal_opened",
      modalId: "product-options",
      itemId: "brownie-recheado",
    });

    jest.advanceTimersByTime(2500);
    rendered.getByTestId("dialog").dispatchEvent(new Event("close"));
    rendered.unmount();

    expect(trackMock).toHaveBeenCalledTimes(2);
    expect(trackMock).toHaveBeenLastCalledWith({
      type: "modal_closed",
      modalId: "product-options",
      itemId: "brownie-recheado",
      durationMs: 2500,
    });
  });
});
