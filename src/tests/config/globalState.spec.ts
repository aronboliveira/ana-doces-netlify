import type { Root } from "react-dom/client";
import {
  deleteRoot,
  getRoot,
  registerRoot,
  setMainItems,
  setPathInfo,
  store,
  INDEX_ROOT_KEYS,
} from "src/config/store";

describe("global state lifted into Redux", () => {
  test("mainItems replaces the former mutable module global", () => {
    store.dispatch(setMainItems([["brownie-simples", 1]]));
    expect(store.getState().app.mainItems).toEqual([["brownie-simples", 1]]);
  });

  test("pathInfo replaces the former mutable module global", () => {
    store.dispatch(
      setPathInfo({ currentPath: "/a?&x", prevPath: "/a" })
    );
    expect(store.getState().app.pathInfo).toEqual({
      currentPath: "/a?&x",
      prevPath: "/a",
    });
  });

  test("roots registry replaces module-level root handles and AppContext state", () => {
    const fakeRoot = {
      render: jest.fn(),
      unmount: jest.fn(),
    } as unknown as Root;
    registerRoot(INDEX_ROOT_KEYS.main, fakeRoot);
    expect(getRoot(INDEX_ROOT_KEYS.main)).toBe(fakeRoot);
    expect(store.getState().roots.rootsState.get(INDEX_ROOT_KEYS.main)).toBe(
      fakeRoot
    );

    store.dispatch(deleteRoot(INDEX_ROOT_KEYS.main));
    expect(getRoot(INDEX_ROOT_KEYS.main)).toBeUndefined();
  });
});
