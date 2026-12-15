import { createContext, useCallback, useMemo } from "react";
import { Provider } from "react-redux";
import { Root } from "react-dom/client";
import { voidishAppContext } from "src/declarations/types";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../config/reduxHooks";
import { deleteRoot, setRoot as setRootAction, store } from "../config/store";
import AnaDocesApp from "./AnaDocesApp";
import TelemetryConsent from "../telemetry/TelemetryConsent";

export const AppContext = createContext<voidishAppContext>(undefined);

function AppProviderContent() {
  const dispatch = useAppDispatch(),
    rootsState = useAppSelector((state) => state.roots.rootsState),
    setRoot = useCallback(
      async (id: string, root: Root): Promise<void> => {
        dispatch(setRootAction({ id, root }));
      },
      [dispatch],
    ),
    deleteRegisteredRoot = useCallback(
      (id: string): void => {
        dispatch(deleteRoot(id));
      },
      [dispatch],
    );

  const contextValue = useMemo(
    () => ({ rootsState, setRoot, deleteRoot: deleteRegisteredRoot }),
    [rootsState, setRoot, deleteRegisteredRoot]
  );

  return (
    <AppContext.Provider value={contextValue}>
      <Router>
        <Routes>
          <Route path="*" element={<AnaDocesApp />} />
        </Routes>
        <TelemetryConsent />
      </Router>
    </AppContext.Provider>
  );
}

/** The Redux Provider lives here so every consumer of AppContext is wired to
 * the same store, regardless of which React root renders it. */
export default function AppProvider() {
  return (
    <Provider store={store}>
      <AppProviderContent />
    </Provider>
  );
}

// Kept for type parity with the legacy RootAction-based reducer API.
export type { RootAction } from "src/declarations/types";
