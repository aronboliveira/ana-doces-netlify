import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TelemetryConsent from "src/telemetry/TelemetryConsent";
import {
  disposeTelemetryConsent,
  getTelemetryConsent,
  isTelemetryCategoryEnabled,
  refreshTelemetryConsent,
  TELEMETRY_CONSENT_KEY,
  TELEMETRY_SESSION_KEY,
} from "src/telemetry/consent";

jest.mock("src/config/telemetry", () => ({
  telemetryBrowserEnabled: true,
}));

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.open = false;
    },
  });
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  refreshTelemetryConsent();
});

afterEach(() => disposeTelemetryConsent());

function storedCategories() {
  const raw = localStorage.getItem(TELEMETRY_CONSENT_KEY);
  expect(raw).not.toBeNull();
  return JSON.parse(raw as string) as {
    version: number;
    categories: Record<string, boolean>;
  };
}

describe("TelemetryConsent", () => {
  test("states clearly that data is anonymous and offers granular choices", () => {
    render(<TelemetryConsent />);
    expect(
      screen.getByRole("heading", { name: "Estatísticas anônimas de uso" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Os dados coletados são anônimos/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Escolher dados" })
    ).toBeInTheDocument();
    expect(localStorage.getItem(TELEMETRY_CONSENT_KEY)).toBeNull();
  });

  test("keeps the long explanation collapsed so the choices stay above the fold", () => {
    const { container } = render(<TelemetryConsent />);
    const details = container.querySelector("details");
    expect(details).not.toBeNull();
    expect(details?.open).toBe(false);
    // The anonymity sentence is the only body copy that stays visible.
    expect(details).not.toContainElement(
      screen.getByText(/Os dados coletados são anônimos/i)
    );
    expect(details).toContainElement(
      screen.getByText(/Podemos coletar como você usa este cardápio/i)
    );
    expect(details).toContainElement(
      screen.getByText(/criaremos um código aleatório válido apenas nesta aba/i)
    );
  });

  test("publishes its height for floating hints and clears it on unmount", () => {
    const { unmount } = render(<TelemetryConsent />);
    // jsdom has no layout, so the measured height is 0; the custom property
    // still has to exist while the strip is mounted, because fixed elements
    // (the touch hint) offset themselves by it.
    expect(
      document.documentElement.style.getPropertyValue("--consent-strip-h")
    ).toBe("0px");
    unmount();
    expect(
      document.documentElement.style.getPropertyValue("--consent-strip-h")
    ).toBe("");
  });

  test("the main actions enable or disable every category", async () => {
    const user = userEvent.setup();
    render(<TelemetryConsent />);
    await user.click(screen.getByRole("button", { name: "Não permitir" }));
    expect(storedCategories().categories).toEqual({
      visits: false,
      interactions: false,
      scroll: false,
      modals: false,
    });
    expect(getTelemetryConsent()).toBe("denied");

    await user.click(screen.getByRole("button", { name: "Privacidade" }));
    await user.click(
      screen.getByRole("button", { name: "Permitir estatísticas" })
    );
    expect(storedCategories().categories).toEqual({
      visits: true,
      interactions: true,
      scroll: true,
      modals: true,
    });
    expect(getTelemetryConsent()).toBe("granted");
  });

  test("allows visit counting without enabling any other category", async () => {
    const user = userEvent.setup();
    render(<TelemetryConsent />);
    await user.click(screen.getByRole("button", { name: "Escolher dados" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.click(
      screen.getByRole("switch", { name: /Contagem anônima de visitas/i })
    );
    await user.click(screen.getByRole("button", { name: "Salvar escolhas" }));

    expect(storedCategories().categories).toEqual({
      visits: true,
      interactions: false,
      scroll: false,
      modals: false,
    });
    expect(isTelemetryCategoryEnabled("visits")).toBe(true);
    expect(isTelemetryCategoryEnabled("interactions")).toBe(false);
    expect(isTelemetryCategoryEnabled("scroll")).toBe(false);
    expect(isTelemetryCategoryEnabled("modals")).toBe(false);
  });

  test("the master switch is derived UX and persists no flag of its own", async () => {
    const user = userEvent.setup();
    render(<TelemetryConsent />);
    await user.click(screen.getByRole("button", { name: "Escolher dados" }));
    const master = screen.getByRole("switch", {
      name: /Permitir todas as categorias/i,
    });

    await user.click(master);
    for (const input of screen.getAllByRole("switch"))
      expect(input).toBeChecked();
    await user.click(master);
    for (const input of screen.getAllByRole("switch"))
      expect(input).not.toBeChecked();

    await user.click(screen.getByRole("button", { name: "Salvar escolhas" }));
    const stored = storedCategories();
    expect(stored.categories).toEqual({
      visits: false,
      interactions: false,
      scroll: false,
      modals: false,
    });
    expect(stored).not.toHaveProperty("all");
    expect(stored).not.toHaveProperty("master");
    expect(getTelemetryConsent()).toBe("denied");
  });

  test("revocation clears the session ID and cross-tab removal resets consent", async () => {
    const user = userEvent.setup();
    render(<TelemetryConsent />);
    await user.click(
      screen.getByRole("button", { name: "Permitir estatísticas" })
    );
    sessionStorage.setItem(TELEMETRY_SESSION_KEY, "old-session");

    await user.click(screen.getByRole("button", { name: "Privacidade" }));
    await user.click(screen.getByRole("button", { name: "Não permitir" }));
    expect(sessionStorage.getItem(TELEMETRY_SESSION_KEY)).toBeNull();

    localStorage.removeItem(TELEMETRY_CONSENT_KEY);
    fireEvent(
      window,
      new StorageEvent("storage", {
        key: TELEMETRY_CONSENT_KEY,
        newValue: null,
      })
    );
    expect(getTelemetryConsent()).toBe("unknown");
  });

  test("closing without choosing stores neither consent nor a session ID", async () => {
    const user = userEvent.setup();
    render(<TelemetryConsent />);
    await user.click(
      screen.getByRole("button", { name: "Fechar sem escolher" })
    );
    expect(localStorage.getItem(TELEMETRY_CONSENT_KEY)).toBeNull();
    expect(sessionStorage.getItem(TELEMETRY_SESSION_KEY)).toBeNull();
    expect(
      screen.getByRole("button", { name: "Privacidade" })
    ).toBeInTheDocument();
  });

  test("dims the privacy chip only after its initial 3s hold", async () => {
    jest.useFakeTimers();
    try {
      const user = userEvent.setup({
        advanceTimers: jest.advanceTimersByTime,
      });
      render(<TelemetryConsent />);
      await user.click(
        screen.getByRole("button", { name: "Fechar sem escolher" })
      );
      const chip = screen.getByRole("button", { name: "Privacidade" });
      // `@starting-style` holds it at opacity 1 for the first 3s; the settled
      // class drops the transition delay so hover-out fades in 0.5s.
      expect(chip).not.toHaveAttribute("data-settled");
      act(() => {
        jest.advanceTimersByTime(3500);
      });
      expect(chip).toHaveAttribute("data-settled", "true");
    } finally {
      jest.useRealTimers();
    }
  });
});
