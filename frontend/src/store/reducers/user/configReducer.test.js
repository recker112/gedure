import { afterEach, describe, expect, test, vi } from "vitest";

/** El estado inicial se lee del storage al importar: módulo nuevo por test. */
const load = async () => {
  vi.resetModules();
  return import("./configReducer");
};

describe("configReducer: theme", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  test('sin preferencia guardada ni matchMedia es "light"', async () => {
    const { default: reducer } = await load();
    expect(reducer(undefined, { type: "@@init" }).theme).toBe("light");
  });

  test("sin preferencia guardada sigue al sistema", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { default: reducer } = await load();
    expect(reducer(undefined, { type: "@@init" }).theme).toBe("dark");
  });

  test("lee la preferencia guardada al importarse", async () => {
    window.localStorage.setItem("gd.userConfig.theme", '"dark"');
    const { default: reducer } = await load();
    expect(reducer(undefined, { type: "@@init" }).theme).toBe("dark");
  });

  test("toggleTheme alterna y persiste", async () => {
    const { default: reducer, toggleTheme } = await load();
    const dark = reducer({ theme: "light" }, toggleTheme());
    expect(dark.theme).toBe("dark");
    expect(window.localStorage.getItem("gd.userConfig.theme")).toBe('"dark"');
    expect(reducer(dark, toggleTheme()).theme).toBe("light");
  });

  test("updateUserConfig con notSave no toca el storage", async () => {
    const { default: reducer, updateUserConfig } = await load();
    const state = reducer({ theme: "light" }, updateUserConfig({ key: "theme", value: "dark", notSave: true }));
    expect(state.theme).toBe("dark");
    expect(window.localStorage.getItem("gd.userConfig.theme")).toBeNull();
  });
});

describe("configReducer: notificationSound", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  test("inicia desactivado por defecto y expone el selector", async () => {
    const { default: reducer, selectNotificationSound } = await load();
    const state = reducer(undefined, { type: "@@init" });
    expect(state.notificationSound).toBe(false);
    expect(selectNotificationSound({ userConfig: state })).toBe(false);
  });

  test("lee true desde storage e ignora valores no booleanos", async () => {
    window.localStorage.setItem("gd.userConfig.notificationSound", "true");
    let mod = await load();
    expect(mod.default(undefined, { type: "@@init" }).notificationSound).toBe(true);

    window.localStorage.setItem("gd.userConfig.notificationSound", '"yes"');
    mod = await load();
    expect(mod.default(undefined, { type: "@@init" }).notificationSound).toBe(false);
  });

  test("persiste con updateUserConfig y respeta notSave", async () => {
    const { default: reducer, updateUserConfig } = await load();
    const enabled = reducer(
      { theme: "light", notificationSound: false },
      updateUserConfig({ key: "notificationSound", value: true }),
    );
    expect(enabled.notificationSound).toBe(true);
    expect(window.localStorage.getItem("gd.userConfig.notificationSound")).toBe("true");

    window.localStorage.clear();
    const unsaved = reducer(enabled, updateUserConfig({ key: "notificationSound", value: false, notSave: true }));
    expect(unsaved.notificationSound).toBe(false);
    expect(window.localStorage.getItem("gd.userConfig.notificationSound")).toBeNull();
  });
});

describe("configReducer: themeVariant", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  test('inicia en "default" y lee la variante guardada', async () => {
    let mod = await load();
    expect(mod.default(undefined, { type: "@@init" }).themeVariant).toBe("default");

    window.localStorage.setItem("gd.userConfig.themeVariant", '"rosa"');
    mod = await load();
    expect(mod.default(undefined, { type: "@@init" }).themeVariant).toBe("rosa");
  });

  test("persiste themeVariant con updateUserConfig", async () => {
    const { default: reducer, updateUserConfig } = await load();
    const next = reducer(
      { theme: "light", themeVariant: "default", notificationSound: false },
      updateUserConfig({ key: "themeVariant", value: "rosa" }),
    );
    expect(next.themeVariant).toBe("rosa");
    expect(window.localStorage.getItem("gd.userConfig.themeVariant")).toBe('"rosa"');
  });
});
