import { render } from "@testing-library/react";
import TelemetryConsent from "src/telemetry/TelemetryConsent";
import {
  TELEMETRY_CONSENT_KEY,
  TELEMETRY_SESSION_KEY,
} from "src/telemetry/consent";

// Production default: the consent strip must not exist at all until a
// deliberate, production-scoped `telemetry_enabled=1` build ships.
jest.mock("src/config/telemetry", () => ({
  telemetryBrowserEnabled: false,
}));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("TelemetryConsent (disabled build)", () => {
  test("renders nothing and offers no privacy entry point", () => {
    const { container } = render(<TelemetryConsent />);
    expect(container).toBeEmptyDOMElement();
  });

  test("does not create consent or session storage on its own", () => {
    render(<TelemetryConsent />);
    expect(localStorage.getItem(TELEMETRY_CONSENT_KEY)).toBeNull();
    expect(sessionStorage.getItem(TELEMETRY_SESSION_KEY)).toBeNull();
  });
});
