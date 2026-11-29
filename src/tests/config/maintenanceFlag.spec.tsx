import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import MaintenanceBar from "src/interactives/MaintenanceBar";
import MaintenanceModal from "src/modals/MaintenanceModal";
import {
  setMaintenanceMode,
  systemConfigReducer,
} from "src/config/store";

function withFlag(enabled: boolean) {
  const store = configureStore({
    reducer: { systemConfig: systemConfigReducer },
  });
  store.dispatch(setMaintenanceMode(enabled));
  return store;
}

describe("maintenance_mode feature flag", () => {
  test("flag 0 renders neither the maintenance header bar nor the modal/backdrop", () => {
    const store = withFlag(false);
    const bar = render(
      <Provider store={store}>
        <MaintenanceBar onShowModal={() => {}} onDismiss={() => {}} />
      </Provider>
    );
    expect(bar.container).toBeEmptyDOMElement();
    bar.unmount();

    const modal = render(
      <Provider store={store}>
        <MaintenanceModal onDismiss={() => {}} />
      </Provider>
    );
    expect(modal.container).toBeEmptyDOMElement();
  });

  test("flag 1 renders both the maintenance header bar and the modal", () => {
    const store = withFlag(true);
    render(
      <Provider store={store}>
        <MaintenanceBar onShowModal={() => {}} onDismiss={() => {}} />
      </Provider>
    );
    expect(
      screen.getByText(/Cardápio em manutenção/)
    ).toBeInTheDocument();
    expect(screen.getByText("Saiba mais")).toBeInTheDocument();

    const modal = render(
      <Provider store={store}>
        <MaintenanceModal onDismiss={() => {}} />
      </Provider>
    );
    expect(
      screen.getByText("Cardápio em manutenção")
    ).toBeInTheDocument();
    expect(modal.container.querySelector("dialog")).toBeInTheDocument();
  });
});
