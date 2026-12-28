import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { describe, expect, test, vi } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const swCode = readFileSync(resolve(here, "../../public/gedure-sw.js"), "utf8");

function loadSw({ userAgent = "Mozilla/5.0 Chrome/130.0", clients = [], existing = [] } = {}) {
  const listeners = {};
  const showNotification = vi.fn(async () => {});
  const openWindow = vi.fn(async () => {});

  const self = {
    location: { origin: "https://gedure.test" },
    navigator: { userAgent },
    skipWaiting: vi.fn(),
    clients: {
      claim: vi.fn(async () => {}),
      matchAll: vi.fn(async () => clients),
      openWindow,
    },
    registration: {
      getNotifications: vi.fn(async () => existing),
      showNotification,
    },
    addEventListener: (name, cb) => {
      listeners[name] = cb;
    },
  };

  vm.runInNewContext(swCode, { self, URL });

  return { self, listeners, showNotification, openWindow, api: self.__gdsw };
}

describe("public/gedure-sw.js", () => {
  test("no registra listener de fetch", () => {
    const { listeners } = loadSw();
    expect(listeners.fetch).toBeUndefined();
    expect(listeners.push).toBeTypeOf("function");
    expect(listeners.notificationclick).toBeTypeOf("function");
  });

  test("detecta Safari/WebKit (incluyendo PWA iOS sin token Safari/) y excluye Chrome/Firefox/Android", () => {
    const { api } = loadSw();
    expect(api.isWebKit("Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148")).toBe(true);
    expect(api.isWebKit("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15")).toBe(true);
    expect(api.isWebKit("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36")).toBe(false);
    expect(api.isWebKit("Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 CriOS/130.0")).toBe(false);
    expect(api.isWebKit("Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0")).toBe(false);
  });

  test("shouldShow oculta aviso si hay ventana visible en no-Safari pero siempre lo muestra en WebKit", () => {
    const { api } = loadSw();
    const visible = [{ visibilityState: "visible" }];
    const hidden = [{ visibilityState: "hidden" }];

    expect(api.shouldShow(visible, "Chrome/130.0")).toBe(false);
    expect(api.shouldShow(hidden, "Chrome/130.0")).toBe(true);
    expect(api.shouldShow(visible, "Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148")).toBe(true);
  });

  test("agrupa avisos repetidos del mismo tag conservando url común o null si difieren", () => {
    const { api } = loadSw();
    const primero = api.buildNotification(
      { title: "Pago aprobado", body: "Ref 1234", tag: "pago_verificado", data: { id: "a1", type: "pago_verificado", url: "/gedure/mis-finanzas" } },
      [],
    );
    expect(primero.title).toBe("Pago aprobado");
    expect(primero.options.data).toEqual({ url: "/gedure/mis-finanzas", id: "a1", type: "pago_verificado", count: 1 });

    const segundoMismaUrl = api.buildNotification(
      { title: "Otro pago", body: "Ref 5678", tag: "pago_verificado", data: { id: "a2", type: "pago_verificado", url: "/gedure/mis-finanzas" } },
      [{ data: primero.options.data }],
    );
    expect(segundoMismaUrl.title).toBe("Tienes 2 notificaciones nuevas");
    expect(segundoMismaUrl.options.body).toBe("Otro pago");
    expect(segundoMismaUrl.options.renotify).toBe(true);
    expect(segundoMismaUrl.options.data).toEqual({ url: "/gedure/mis-finanzas", id: null, type: "pago_verificado", count: 2 });

    const terceroUrlDistinta = api.buildNotification(
      { title: "Tercero", tag: "pago_verificado", data: { id: "a3", type: "pago_verificado", url: "/gedure/cartelera" } },
      [{ data: segundoMismaUrl.options.data }],
    );
    expect(terceroUrlDistinta.title).toBe("Tienes 3 notificaciones nuevas");
    expect(terceroUrlDistinta.options.data.url).toBeNull();
  });

  test("safeUrl permite rutas del mismo origen y cae a /gedure ante orígenes externos", () => {
    const { api } = loadSw();
    expect(api.safeUrl("/gedure/preseleccion?solicitud=10", "https://gedure.test")).toBe("/gedure/preseleccion?solicitud=10");
    expect(api.safeUrl("https://evil.test/phish", "https://gedure.test")).toBe("/gedure");
    expect(api.safeUrl("//evil.test/phish", "https://gedure.test")).toBe("/gedure");
    expect(api.safeUrl("javascript:alert(1)", "https://gedure.test")).toBe("/gedure");
    expect(api.safeUrl("", "https://gedure.test")).toBe("/gedure");
  });

  test("notificationclick enfoca cliente existente con postMessage o abre ventana nueva", async () => {
    const focus = vi.fn(async () => {});
    const postMessage = vi.fn();
    const close = vi.fn();
    const swConCliente = loadSw({
      clients: [{ focused: false, visibilityState: "hidden", focus, postMessage }],
    });

    let pending;
    swConCliente.listeners.notificationclick({
      notification: { close, data: { url: "/gedure/cartelera", id: "uuid-99" } },
      waitUntil: (p) => {
        pending = p;
      },
    });
    await pending;

    expect(close).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith({ type: "gd:push-click", url: "/gedure/cartelera", id: "uuid-99" });

    const swSinCliente = loadSw({ clients: [] });
    swSinCliente.listeners.notificationclick({
      notification: { close: vi.fn(), data: { url: "/gedure/mis-finanzas", id: "uuid-100" } },
      waitUntil: (p) => {
        pending = p;
      },
    });
    await pending;

    expect(swSinCliente.openWindow).toHaveBeenCalledWith("/gedure/mis-finanzas");
  });

  test("push omite showNotification con ventana visible en Chrome y muestra con ventana oculta", async () => {
    const payload = { title: "Nueva boleta", body: "Ya disponible", tag: "boleta_publicada", data: { id: "b1", url: "/gedure" } };
    const swVisible = loadSw({ clients: [{ visibilityState: "visible" }] });
    let pending;
    swVisible.listeners.push({ data: { json: () => payload }, waitUntil: (p) => { pending = p; } });
    await pending;
    expect(swVisible.showNotification).not.toHaveBeenCalled();

    const swOculta = loadSw({ clients: [{ visibilityState: "hidden" }] });
    swOculta.listeners.push({ data: { json: () => payload }, waitUntil: (p) => { pending = p; } });
    await pending;
    expect(swOculta.showNotification).toHaveBeenCalledTimes(1);
  });
});
