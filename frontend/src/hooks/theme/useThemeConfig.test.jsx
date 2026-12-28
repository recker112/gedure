import { afterEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";

import configReducer, { updateUserConfig } from "../../store/reducers/user/configReducer";
import { useThemeConfig } from "./useThemeConfig";

function makeStore(initialTheme = "light") {
  return configureStore({
    reducer: { userConfig: configReducer },
    preloadedState: {
      userConfig: {
        theme: initialTheme,
        reduceMotion: false,
      },
    },
  });
}

function makeWrapper(store) {
  return function Wrapper({ children }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

describe("useThemeConfig", () => {
  afterEach(() => {
    delete document.documentElement.dataset.themeSwitching;
    vi.restoreAllMocks();
  });

  test("no marca data-theme-switching en el montaje inicial", () => {
    const store = makeStore("light");
    renderHook(() => useThemeConfig(), { wrapper: makeWrapper(store) });

    expect(document.documentElement.dataset.themeSwitching).toBeUndefined();
  });

  test("suprime transiciones durante dos frames al cambiar de tema", () => {
    const frames = [];
    let nextId = 1;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextId++;
      frames.push({ id, cb });
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    const store = makeStore("light");
    renderHook(() => useThemeConfig(), { wrapper: makeWrapper(store) });

    act(() => {
      store.dispatch(updateUserConfig({ key: "theme", value: "dark", notSave: true }));
    });

    expect(document.documentElement.dataset.themeSwitching).toBe("");
    expect(frames).toHaveLength(1);

    act(() => {
      frames.shift().cb(0);
    });
    expect(document.documentElement.dataset.themeSwitching).toBe("");
    expect(frames).toHaveLength(1);

    act(() => {
      frames.shift().cb(16);
    });
    expect(document.documentElement.dataset.themeSwitching).toBeUndefined();
  });

  test("limpia data-theme-switching y cancela frames si se desmonta durante el cambio", () => {
    let nextId = 1;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => nextId++);
    const cancelSpy = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});

    const store = makeStore("light");
    const { unmount } = renderHook(() => useThemeConfig(), { wrapper: makeWrapper(store) });

    act(() => {
      store.dispatch(updateUserConfig({ key: "theme", value: "dark", notSave: true }));
    });
    expect(document.documentElement.dataset.themeSwitching).toBe("");

    unmount();
    expect(cancelSpy).toHaveBeenCalled();
    expect(document.documentElement.dataset.themeSwitching).toBeUndefined();
  });
});
