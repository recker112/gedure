import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { Provider } from "react-redux";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import RootLayout from "../components/routers/RootLayout";
import * as notificationSound from "../notifications/notificationSound";
import store from "../store";
import { logoutApp } from "../store/reducers/auth/authReducer";
import {
  selectLastAcademicEvent,
  selectRealtimeConnected,
  selectUnreadCount,
  setRealtimeStatus,
} from "../store/reducers/realtime/realtimeReducer";
import { updateUserConfig } from "../store/reducers/user/configReducer";
import { FULL_KEY, resetAuth, signIn } from "../test/authBackend";
import RealtimeBridge from "./RealtimeBridge";

const theme = createTheme();

function createFakeEcho() {
  const channels = new Map();
  const stateHandlers = new Set();

  const makeChannel = (name) => {
    const listeners = new Map();
    let notifHandler = null;
    const ch = {
      name,
      listen(event, cb) {
        listeners.set(event, cb);
        return ch;
      },
      notification(cb) {
        notifHandler = cb;
        return ch;
      },
      emit(event, payload) {
        listeners.get(event)?.(payload);
      },
      emitNotification(payload) {
        notifHandler?.(payload);
      },
    };
    channels.set(name, ch);
    return ch;
  };

  return {
    channels,
    echo: {
      connector: {
        pusher: {
          connection: {
            state: "connected",
            bind(evt, cb) {
              if (evt === "state_change") stateHandlers.add(cb);
            },
            unbind(evt, cb) {
              if (evt === "state_change") stateHandlers.delete(cb);
            },
          },
        },
      },
      join: vi.fn((name) => makeChannel(name)),
      leave: vi.fn(),
      disconnect: vi.fn(),
    },
    setState(current) {
      for (const cb of stateHandlers) cb({ current });
    },
  };
}

describe("RealtimeBridge", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    store.dispatch(updateUserConfig({ key: "notificationSound", value: false, notSave: true }));
    window.localStorage.clear();
    resetAuth();
    vi.restoreAllMocks();
  });

  test("se une con presencia, actualiza permisos, contador, evento académico y revoca sesión", async () => {
    signIn({
      apiKey: FULL_KEY,
      permissions: { "notas.nota.update": true },
      user: { id: 1, unread_notifications_count: 1 },
    });

    const fake = createFakeEcho();
    render(
      <Provider store={store}>
        <RealtimeBridge echoFactory={() => fake.echo} />
      </Provider>,
    );

    await waitFor(() => {
      expect(fake.echo.join).toHaveBeenCalledWith("App.Models.User.1");
      expect(fake.echo.join).toHaveBeenCalledWith("academico.estado");
    });

    expect(selectRealtimeConnected(store.getState())).toBe(true);
    expect(selectUnreadCount(store.getState())).toBe(1);

    const userCh = fake.channels.get("App.Models.User.1");
    const acadCh = fake.channels.get("academico.estado");

    act(() => {
      userCh.emit(".permissions.updated", {
        permissions: { "finanzas.pago.show": true },
        roles: ["admin"],
        is_owner: false,
      });
    });
    expect(store.getState().auth.permissions).toEqual({ "finanzas.pago.show": true });

    act(() => {
      userCh.emitNotification({
        id: "uuid-1",
        type: "boleta_publicada",
        title: "Boleta publicada",
        body: "Ya está disponible.",
      });
    });
    expect(selectUnreadCount(store.getState())).toBe(2);

    act(() => {
      acadCh.emit(".academico.estado.actualizado", {
        periodo_id: 3,
        lapso_id: 9,
        accion: "carga_cerrada",
      });
    });
    expect(selectLastAcademicEvent(store.getState())).toMatchObject({
      periodo_id: 3,
      lapso_id: 9,
      accion: "carga_cerrada",
    });

    // Token no afectado no cierra la sesión
    act(() => {
      userCh.emit(".session.revoked", { all: false, token_ids: [999], reason: "other" });
    });
    expect(store.getState().auth.auth).toBe(true);

    // Token afectado sí cierra la sesión
    act(() => {
      userCh.emit(".session.revoked", { all: false, token_ids: [2], reason: "closed" });
    });
    expect(store.getState().auth.auth).toBe(false);
    expect(store.getState().auth.apiKey).toBeNull();
  });

  test("no se une a academico.estado sin permisos académicos", async () => {
    signIn({
      apiKey: FULL_KEY,
      permissions: { "mis-finanzas.cuenta.show": true },
      user: { id: 5 },
    });

    const fake = createFakeEcho();
    render(
      <Provider store={store}>
        <RealtimeBridge echoFactory={() => fake.echo} />
      </Provider>,
    );

    await waitFor(() => {
      expect(fake.echo.join).toHaveBeenCalledWith("App.Models.User.5");
    });
    expect(fake.echo.join).not.toHaveBeenCalledWith("academico.estado");
  });

  test("RootLayout desmonta EchoStatus al cerrar sesión y evita aviso falso de desconexión", () => {
    vi.useFakeTimers();
    signIn({ apiKey: FULL_KEY, user: { id: 7 } });

    const router = createMemoryRouter(
      [
        {
          element: <RootLayout />,
          children: [{ path: "/", element: <div>Contenido público</div> }],
        },
      ],
      { initialEntries: ["/"] },
    );

    render(
      <Provider store={store}>
        <ThemeProvider theme={theme}>
          <RouterProvider router={router} />
        </ThemeProvider>
      </Provider>,
    );

    expect(screen.getByText("Contenido público")).toBeInTheDocument();

    act(() => {
      store.dispatch(setRealtimeStatus("connected"));
    });
    act(() => {
      store.dispatch(logoutApp());
    });
    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("reproduce sonido solo cuando notificationSound está activo y no reconecta Echo al cambiarlo", async () => {
    const playSpy = vi.spyOn(notificationSound, "playNotificationSound").mockReturnValue(true);
    signIn({ apiKey: FULL_KEY, user: { id: 9, unread_notifications_count: 0 } });

    const fake = createFakeEcho();
    render(
      <Provider store={store}>
        <RealtimeBridge echoFactory={() => fake.echo} />
      </Provider>,
    );

    await waitFor(() => {
      expect(fake.echo.join).toHaveBeenCalledTimes(1);
    });

    const userCh = fake.channels.get("App.Models.User.9");

    // Desactivado por defecto: no suena
    act(() => {
      userCh.emitNotification({ id: "n1", type: "boleta_publicada", title: "Boleta" });
    });
    expect(playSpy).not.toHaveBeenCalled();

    // Activar sonido: no debe reconectar ni volver a unirse al canal
    act(() => {
      store.dispatch(updateUserConfig({ key: "notificationSound", value: true }));
    });
    expect(fake.echo.join).toHaveBeenCalledTimes(1);
    expect(fake.echo.disconnect).not.toHaveBeenCalled();

    act(() => {
      userCh.emitNotification({ id: "n2", type: "boleta_publicada", title: "Boleta" });
    });
    expect(playSpy).toHaveBeenCalledTimes(1);
  });

  test("sincroniza notificationSound entre pestañas vía evento storage", () => {
    signIn({ apiKey: FULL_KEY, user: { id: 10 } });
    const fake = createFakeEcho();

    render(
      <Provider store={store}>
        <RealtimeBridge echoFactory={() => fake.echo} />
      </Provider>,
    );

    window.localStorage.setItem("gd.userConfig.notificationSound", "true");
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "gd.userConfig.notificationSound" }),
      );
    });
    expect(store.getState().userConfig.notificationSound).toBe(true);

    window.localStorage.setItem("gd.userConfig.notificationSound", "false");
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "gd.userConfig.notificationSound" }),
      );
    });
    expect(store.getState().userConfig.notificationSound).toBe(false);
  });
});
