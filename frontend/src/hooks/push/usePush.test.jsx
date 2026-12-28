import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, useLocation } from "react-router-dom";
import store from "../../store";
import { readLocal, writeLocal } from "../../components/utils/storage";
import { PUSH_USER_KEY } from "../../sw/pushClient";
import { resetAuth, serveAuth, signIn } from "../../test/authBackend";
import { TEST_VAPID, createMockSubscription, mockPushEnv } from "../../test/mockPush";
import usePushClickBridge, { PUSH_CLICK } from "./usePushClickBridge";
import { usePushSubscription } from "./usePushSubscription";
import usePushSync from "./usePushSync";

function wrapper({ children }) {
  return (
    <Provider store={store}>
      <MemoryRouter initialEntries={["/gedure"]}>{children}</MemoryRouter>
    </Provider>
  );
}

describe("hooks Web Push", () => {
  let pushEnv = null;

  afterEach(() => {
    cleanup();
    pushEnv?.restore();
    pushEnv = null;
    resetAuth();
    vi.restoreAllMocks();
  });

  test("usePushSubscription activa, guarda push.user y al desactivar lo borra", async () => {
    pushEnv = mockPushEnv({ permission: "default" });
    pushEnv.Notification.requestPermission.mockImplementation(async () => {
      pushEnv.Notification.permission = "granted";
      return "granted";
    });
    const backend = serveAuth();
    signIn({ user: { id: 42 }, webpush_server: TEST_VAPID });

    const { result } = renderHook(() => usePushSubscription(), { wrapper });
    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.status).toBe("off");

    await act(async () => {
      await result.current.enable();
    });

    expect(result.current.status).toBe("on");
    expect(readLocal(PUSH_USER_KEY, null)).toBe(42);
    expect(backend.calls.some((c) => c.method === "POST" && c.path === "/webpush/subscribe")).toBe(true);

    await act(async () => {
      await result.current.disable();
    });

    expect(result.current.status).toBe("off");
    expect(readLocal(PUSH_USER_KEY, null)).toBeNull();
    expect(backend.calls.some((c) => c.method === "POST" && c.path === "/webpush/unsubscribe")).toBe(true);
  });

  test("usePushSync anula suscripción ajena y re-suscribe en silencio a la misma persona", async () => {
    const subAjena = createMockSubscription();
    pushEnv = mockPushEnv({ permission: "granted", initialSubscription: subAjena });
    const backend = serveAuth();

    // Dispositivo compartido: suscripción de usuario 99, entra usuario 1
    writeLocal(PUSH_USER_KEY, 99);
    signIn({ user: { id: 1 }, webpush_server: TEST_VAPID });
    renderHook(() => usePushSync(), { wrapper });

    await waitFor(() => {
      expect(subAjena.unsubscribe).toHaveBeenCalledTimes(1);
    });

    cleanup();
    resetAuth();
    pushEnv.setSubscription(null);
    writeLocal(PUSH_USER_KEY, 7);
    signIn({ user: { id: 7 }, webpush_server: TEST_VAPID });
    renderHook(() => usePushSync(), { wrapper });

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "POST" && c.path === "/webpush/subscribe")).toBe(true);
    });
  });

  test("usePushClickBridge navega a rutas internas y marca como leída si trae id", async () => {
    pushEnv = mockPushEnv();
    const backend = serveAuth({
      "POST /notificaciones/uuid-abc/leer": {
        body: { status: 200, meta: { unread_count: 0 } },
      },
    });

    const { result } = renderHook(
      () => {
        usePushClickBridge();
        return useLocation();
      },
      { wrapper },
    );

    act(() => {
      pushEnv.serviceWorker.dispatchMessage({
        type: PUSH_CLICK,
        url: "/gedure/cartelera",
        id: "uuid-abc",
      });
    });

    await waitFor(() => {
      expect(result.current.pathname).toBe("/gedure/cartelera");
      expect(backend.calls.some((c) => c.method === "POST" && c.path === "/notificaciones/uuid-abc/leer")).toBe(true);
    });

    // Ignora URLs externas
    act(() => {
      pushEnv.serviceWorker.dispatchMessage({
        type: PUSH_CLICK,
        url: "https://evil.test",
        id: "uuid-xyz",
      });
    });
    expect(result.current.pathname).toBe("/gedure/cartelera");
  });
});
