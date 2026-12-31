import { afterEach, describe, expect, test, vi } from "vitest";

import store from "./store";
import { mockRoutes } from "./test/mockFetch";
import { logoutApp } from "./store/reducers/auth/authReducer";
import { authApi } from "./store/services/auth/AuthApi";

describe("store", () => {
  afterEach(() => window.localStorage.clear());

  test("monta los slices userConfig, auth, realtime y una sola API (baseApi)", () => {
    expect(store.getState()).toHaveProperty("userConfig.theme");
    expect(store.getState()).toHaveProperty("auth.auth", false);
    expect(store.getState()).toHaveProperty("realtime.status", "disconnected");
    expect(store.getState()).toHaveProperty("baseApi");
    expect(Object.keys(store.getState()).sort()).toEqual(["auth", "baseApi", "realtime", "tour", "userConfig"]);
  });

  test("logoutApp descarta lo que la API base tenía en caché", async () => {
    mockRoutes({ "POST /auth/security/email/send": { body: { status: 200, msg: "Enviado" } } });
    await store.dispatch(authApi.endpoints.forgot.initiate({ body: { login: "12345678" } }));
    expect(Object.keys(store.getState().baseApi.mutations)).not.toHaveLength(0);

    store.dispatch(logoutApp());

    expect(store.getState().baseApi.mutations).toEqual({});
  });

  test("ningún módulo inyecta un endpoint duplicado en baseApi", async () => {
    const seen = new Map();
    const collisions = [];

    vi.resetModules();
    const { baseApi: freshBaseApi } = await import("./store/services/baseApi.js");
    const origInject = freshBaseApi.injectEndpoints.bind(freshBaseApi);

    const spy = vi.spyOn(freshBaseApi, "injectEndpoints").mockImplementation((options) => {
      const dummyBuilder = {
        query: () => ({}),
        mutation: () => ({}),
        infiniteQuery: () => ({}),
      };
      const defined = options.endpoints(dummyBuilder);
      for (const name of Object.keys(defined)) {
        if (seen.has(name)) collisions.push(name);
        seen.set(name, true);
      }
      return origInject(options);
    });

    try {
      const apiModules = import.meta.glob("./**/*Api.js");
      for (const [path, load] of Object.entries(apiModules)) {
        if (path === "./store/services/baseApi.js") continue;
        await load();
      }
    } finally {
      spy.mockRestore();
    }

    expect(collisions).toEqual([]);
    expect(Object.keys(freshBaseApi.endpoints)).toEqual(
      expect.arrayContaining(["descargarPlantillaDocumento", "descargarPlantillaImportacion"]),
    );
  });
});
