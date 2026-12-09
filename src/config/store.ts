import {
  configureStore,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { enableMapSet } from "immer";
import type { Root } from "react-dom/client";
import type { looseNum } from "../declarations/types";
import { maintenanceModeEnabled } from "./maintenance";
import {
  EMPTY_MENU_CONFIG,
  type MenuConfig,
  type MenuConfigStatus,
} from "./menuConfig";

// The roots registry holds React Root instances (not plain data).
enableMapSet();

/** Global system configuration. `maintenanceMode` defaults to
 * `maintenance_mode=0|1` from the root .env (injected by Vite); `menuConfig`
 * starts empty so the bundled catalog renders immediately, then is filled from
 * the sender app's snapshot (or stays empty on any failure). */
const systemConfigSlice = createSlice({
  name: "systemConfig",
  initialState: {
    maintenanceMode: maintenanceModeEnabled,
    menuConfig: EMPTY_MENU_CONFIG as MenuConfig,
    menuConfigStatus: "idle" as MenuConfigStatus,
  },
  reducers: {
    setMaintenanceMode(state, action: PayloadAction<boolean>) {
      state.maintenanceMode = action.payload;
    },
    setMenuConfig(
      state,
      action: PayloadAction<{ config: MenuConfig; status: MenuConfigStatus }>
    ) {
      state.menuConfig = action.payload.config;
      state.menuConfigStatus = action.payload.status;
    },
  },
});

/** Former module-level globals from src/index.tsx. */
interface AppState {
  mainItems: Array<looseNum[]>;
  pathInfo: { currentPath: string; prevPath: string };
  productMaxPrices: Record<string, number>;
}
const appSlice = createSlice({
  name: "app",
  initialState: {
    mainItems: [] as Array<looseNum[]>,
    pathInfo: {
      currentPath: location.href,
      prevPath: location.href,
    },
    productMaxPrices: {},
  } as AppState,
  reducers: {
    setMainItems(state, action: PayloadAction<Array<looseNum[]>>) {
      state.mainItems = action.payload;
    },
    setPathInfo(
      state,
      action: PayloadAction<{ currentPath: string; prevPath: string }>
    ) {
      state.pathInfo = action.payload;
    },
    setProductMaxPrice(
      state,
      action: PayloadAction<{ id: string; value: number }>
    ) {
      const current = state.productMaxPrices[action.payload.id] ?? 0;
      if (action.payload.value > current)
        state.productMaxPrices[action.payload.id] = action.payload.value;
    },
    resetProductMaxPrices(state) {
      state.productMaxPrices = {};
    },
  },
});

/** Former AppContext.useReducer state: the single registry of React roots. */
const rootsSlice = createSlice({
  name: "roots",
  initialState: { rootsState: new Map<string, Root>() },
  reducers: {
    setRoot(state, action: PayloadAction<{ id: string; root: Root }>) {
      state.rootsState.set(action.payload.id, action.payload.root);
    },
    deleteRoot(state, action: PayloadAction<string>) {
      state.rootsState.delete(action.payload);
    },
  },
});

export const { setMaintenanceMode, setMenuConfig } = systemConfigSlice.actions;
export const {
  setMainItems,
  setPathInfo,
  setProductMaxPrice,
  resetProductMaxPrices,
} = appSlice.actions;
export const { setRoot, deleteRoot } = rootsSlice.actions;
export const systemConfigReducer = systemConfigSlice.reducer;

/** Keys used by the imperative bootstrap in index.tsx (distinct from the
 * keys AnaDocesApp uses for its own roots). */
export const INDEX_ROOT_KEYS = {
  main: "__indexMain",
  products: "__indexProductsRoot",
} as const;

export const store = configureStore({
  reducer: {
    systemConfig: systemConfigSlice.reducer,
    app: appSlice.reducer,
    roots: rootsSlice.reducer,
  },
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: {
        // React Root instances are intentionally kept in the roots registry.
        ignoredPaths: ["roots.rootsState"],
        ignoredActionPaths: ["payload.root"],
        ignoredActions: ["roots/setRoot"],
      },
    }),
});

/** Imperative helpers for the non-React bootstrap code in index.tsx. */
export const getRoot = (id: string): Root | undefined =>
  store.getState().roots.rootsState.get(id);
export const registerRoot = (id: string, root: Root): void => {
  store.dispatch(setRoot({ id, root }));
};

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
