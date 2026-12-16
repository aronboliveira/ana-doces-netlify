import { act, fireEvent, render, screen } from "@testing-library/react";
import TouchHint from "src/interactives/TouchHint";

const MESSAGE = "Toque ou clique nos cartões para acessar as opções!";

describe("TouchHint", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    act(() => jest.runOnlyPendingTimers());
    jest.useRealTimers();
  });

  test("grows on mount, shrinks after five seconds and then leaves", () => {
    render(<TouchHint />);
    const hint = screen.getByText(MESSAGE);
    expect(hint.className).not.toMatch(/shrink/);

    act(() => jest.advanceTimersByTime(5000));
    expect(hint.className).toMatch(/shrink/);

    act(() => jest.advanceTimersByTime(350));
    expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument();
  });

  test("shrinks as soon as the user clicks it", () => {
    render(<TouchHint />);
    const hint = screen.getByText(MESSAGE);
    fireEvent.click(hint);
    expect(hint.className).toMatch(/shrink/);
    act(() => jest.advanceTimersByTime(350));
    expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument();
  });
});
