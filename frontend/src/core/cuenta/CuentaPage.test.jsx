import { afterEach, describe, expect, test, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { notify } from "../../components/notify/notify";
import * as notificationSound from "../../notifications/notificationSound";
import store from "../../store";
import { updateUserConfig } from "../../store/reducers/user/configReducer";
import { resetAuth, serveAuth, signIn } from "../../test/authBackend";
import { TEST_VAPID, mockPushEnv } from "../../test/mockPush";
import { renderRoute } from "../../test/renderRoute";

const TIMEOUT = { timeout: 8000 };

const PERFIL = {
  id: 1,
  name: "Administrador Inicial",
  username: "12345678",
  email: "owner@example.com",
  telefono: "0412-1112233",
  direccion: "Av. Bolívar, Turmero",
  sexo: "M",
  password_changed_at: "2026-12-01T10:00:00Z",
  last_login_at: "2026-12-27T12:00:00Z",
  roles: ["owner"],
};

const SESIONES = [
  {
    id: 2,
    name: "Chrome 132 en Linux",
    device: "desktop",
    browser: "Chrome 132",
    os: "Linux",
    ip: "190.73.xx.xx",
    remember: true,
    last_used_at: "2026-12-28T00:00:00Z",
    created_at: "2026-12-27T12:00:00Z",
    expires_at: null,
    actual: true,
  },
  {
    id: 20,
    name: "Safari 18 en iOS 18",
    device: "mobile",
    browser: "Safari 18",
    os: "iOS 18",
    ip: "186.92.xx.xx",
    remember: false,
    last_used_at: "2026-12-26T18:00:00Z",
    created_at: "2026-12-26T15:00:00Z",
    expires_at: null,
    actual: false,
  },
  {
    id: 21,
    name: "Sesión web",
    device: null,
    browser: null,
    os: null,
    ip: null,
    remember: false,
    last_used_at: "2026-12-25T10:00:00Z",
    created_at: "2026-12-25T09:00:00Z",
    expires_at: null,
    actual: false,
  },
];

describe("CuentaPage (/gedure/cuenta)", () => {
  afterEach(() => {
    store.dispatch(updateUserConfig({ key: "themeVariant", value: "default", notSave: true }));
    store.dispatch(updateUserConfig({ key: "notificationSound", value: false, notSave: true }));
    window.localStorage.clear();
    vi.restoreAllMocks();
    resetAuth();
  });

  test("Perfil muestra solo lectura, edita datos y sincroniza auth.user.name en Redux", async () => {
    const user = userEvent.setup();
    const backend = serveAuth({
      "GET /cuenta/perfil": { body: { status: 200, data: PERFIL } },
      "PUT /cuenta/perfil": ({ body }) => ({
        body: {
          status: 200,
          msg: "Perfil actualizado.",
          data: { ...PERFIL, ...body },
          user: { id: 1, name: body.name, username: PERFIL.username, email: PERFIL.email },
        },
      }),
    });

    signIn({ is_owner: true, roles: ["owner"], user: { name: PERFIL.name } });
    renderRoute("/gedure/cuenta");

    expect(await screen.findByText("12345678", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("owner@example.com")).toBeInTheDocument();
    expect(screen.getByText(/gestionado por la administración/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cambiar correo" })).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/Nombre completo/);
    await user.clear(nameInput);
    await user.type(nameInput, "Carlos Mendoza");

    const telInput = screen.getByLabelText(/Teléfono/);
    await user.clear(telInput);
    await user.type(telInput, "04145556677");

    const dirInput = screen.getByLabelText(/Dirección de habitación/);
    await user.clear(dirInput);
    await user.type(dirInput, "Calle Páez, casa 12, Turmero");

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      const put = backend.calls.find((c) => c.method === "PUT" && c.path === "/cuenta/perfil");
      expect(put?.body).toEqual({
        name: "Carlos Mendoza",
        telefono: "0414-5556677",
        direccion: "Calle Páez, casa 12, Turmero",
        sexo: "M",
      });
      expect(store.getState().auth.user.name).toBe("Carlos Mendoza");
    });
  });

  test("Seguridad cambia contraseña y revoca sesiones individual y masivamente", async () => {
    const user = userEvent.setup();
    const backend = serveAuth({
      "GET /cuenta/perfil": { body: { status: 200, data: PERFIL } },
      "GET /cuenta/sesiones": { body: { status: 200, data: SESIONES } },
      "PUT /cuenta/password": { body: { status: 200, msg: "Contraseña actualizada." } },
      "DELETE /cuenta/sesiones/20": { body: { status: 200, msg: "Sesión cerrada." } },
      "DELETE /cuenta/sesiones": { body: { status: 200, msg: "Se cerraron las demás sesiones.", data: { cerradas: 2 } } },
    });

    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure/cuenta?tab=seguridad");

    expect(await screen.findByText("Sesión actual", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("Chrome 132 en Linux")).toBeInTheDocument();
    expect(screen.getByText("Safari 18 en iOS 18")).toBeInTheDocument();
    expect(screen.getByText("Sesión web")).toBeInTheDocument();
    expect(screen.getByText("Escritorio")).toBeInTheDocument();
    expect(screen.getByText("Móvil")).toBeInTheDocument();
    expect(screen.getByText(/IP 190\.73\.xx\.xx · Activa ahora/)).toBeInTheDocument();
    expect(screen.getByText(/IP 186\.92\.xx\.xx/)).toBeInTheDocument();
    expect(screen.getByText(/IP desconocida/)).toBeInTheDocument();

    // Cambiar contraseña
    const newPwd = screen.getByLabelText(/^Nueva contraseña/);
    const pwdForm = newPwd.closest("form");
    const currentPwd = within(pwdForm).getByLabelText(/Contraseña actual/);
    const confirmPwd = within(pwdForm).getByLabelText(/Confirmar nueva contraseña/);

    await user.type(currentPwd, "password123");
    await user.type(newPwd, "nuevaClave456");
    await user.type(confirmPwd, "nuevaClave456");
    await user.click(screen.getByRole("button", { name: "Actualizar contraseña" }));

    await waitFor(() => {
      const put = backend.calls.find((c) => c.method === "PUT" && c.path === "/cuenta/password");
      expect(put?.body).toEqual({
        current_password: "password123",
        password: "nuevaClave456",
        password_confirmation: "nuevaClave456",
      });
      expect(currentPwd).toHaveValue("");
      expect(newPwd).toHaveValue("");
      expect(confirmPwd).toHaveValue("");
    });

    // Cerrar una sesión específica
    const closeButtons = screen.getAllByRole("button", { name: "Cerrar sesión" });
    await user.click(closeButtons[0]);
    let dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cerrar sesión" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "DELETE" && c.path === "/cuenta/sesiones/20")).toBe(true);
    });

    // Cerrar todas las demás sesiones (esperar a que cierre la transición del diálogo)
    await user.click(await screen.findByRole("button", { name: "Cerrar las demás sesiones" }));
    dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cerrar demás sesiones" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "DELETE" && c.path === "/cuenta/sesiones")).toBe(true);
    });
  });

  test("Preferencias muestra apariencia, reinicia guías y refleja estado sin VAPID", async () => {
    const user = userEvent.setup();
    const backend = serveAuth();

    signIn({ is_owner: true, roles: ["owner"], webpush_server: null });
    renderRoute("/gedure/cuenta?tab=preferencias");

    expect(await screen.findByRole("group", { name: "Modo de color" }, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "La Candelaria" })).toBeInTheDocument();
    const rosaBtn = screen.getByRole("button", { name: "Rosa Orquídea" });
    await user.click(rosaBtn);
    expect(store.getState().userConfig.themeVariant).toBe("rosa");
    expect(window.localStorage.getItem("gd.userConfig.themeVariant")).toBe('"rosa"');
    expect(screen.getByText("Notificaciones push (navegador)")).toBeInTheDocument();
    expect(screen.getByText("No disponible")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: /Activar notificaciones push/i })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Reiniciar guías" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Reiniciar" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "DELETE" && c.path === "/cuenta/tours")).toBe(true);
    });
  });

  test("Preferencias permite activar y desactivar Web Push cuando hay clave VAPID", async () => {
    const pushEnv = mockPushEnv({ permission: "default" });
    pushEnv.Notification.requestPermission.mockImplementation(async () => {
      pushEnv.Notification.permission = "granted";
      return "granted";
    });
    const user = userEvent.setup();
    const backend = serveAuth();

    try {
      signIn({ is_owner: true, roles: ["owner"], webpush_server: TEST_VAPID });
      renderRoute("/gedure/cuenta?tab=preferencias");

      const pushSwitch = await screen.findByRole("switch", { name: /Activar notificaciones push/i }, TIMEOUT);
      await waitFor(() => expect(pushSwitch).toBeEnabled());
      expect(pushSwitch).not.toBeChecked();

      await user.click(pushSwitch);
      await waitFor(() => {
        expect(pushSwitch).toBeChecked();
        expect(backend.calls.some((c) => c.method === "POST" && c.path === "/webpush/subscribe")).toBe(true);
      });

      await user.click(pushSwitch);
      await waitFor(() => {
        expect(pushSwitch).not.toBeChecked();
        expect(backend.calls.some((c) => c.method === "POST" && c.path === "/webpush/unsubscribe")).toBe(true);
      });
    } finally {
      pushEnv.restore();
    }
  });

  test("Preferencias permite activar y silenciar notificaciones agrupadas por tipo", async () => {
    const user = userEvent.setup();
    const initialPrefs = [
      {
        type: "preseleccion_recibida",
        label: "Nuevas solicitudes de preselección",
        description: "Avisos cuando ingresa una nueva postulación desde el formulario público.",
        grupo: "gestion",
        enabled: true,
      },
      {
        type: "comunicado_publicado",
        label: "Comunicados institucionales",
        description: "Avisos cuando se publica un nuevo comunicado dirigido a tu cuenta.",
        grupo: "personal",
        enabled: true,
      },
    ];

    const backend = serveAuth({
      "GET /cuenta/notificaciones": { body: { status: 200, data: initialPrefs } },
      "PUT /cuenta/notificaciones": ({ body }) => ({
        body: {
          status: 200,
          msg: "Preferencias de notificaciones actualizadas.",
          data: initialPrefs.map((item) =>
            Object.prototype.hasOwnProperty.call(body.preferences, item.type)
              ? { ...item, enabled: body.preferences[item.type] }
              : item,
          ),
        },
      }),
    });

    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure/cuenta?tab=preferencias");

    expect(await screen.findByText("Gestión administrativa", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("Avisos personales")).toBeInTheDocument();

    const preseleccionSwitch = screen.getByRole("switch", { name: "Nuevas solicitudes de preselección" });
    expect(preseleccionSwitch).toBeChecked();

    await user.click(preseleccionSwitch);

    await waitFor(() => {
      const put = backend.calls.find((c) => c.method === "PUT" && c.path === "/cuenta/notificaciones");
      expect(put?.body).toEqual({ preferences: { preseleccion_recibida: false } });
      expect(preseleccionSwitch).not.toBeChecked();
    });
  });

  test("AccountMenu incluye enlace Mi cuenta hacia /gedure/cuenta", async () => {
    const user = userEvent.setup();
    serveAuth();

    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure");

    const avatarButton = await screen.findByRole("button", { name: /cuenta|menú de usuario/i }, TIMEOUT);
    await user.click(avatarButton);

    const link = await screen.findByRole("menuitem", { name: "Mi cuenta" });
    expect(link).toHaveAttribute("href", "/gedure/cuenta");
  });

  test("Preferencias permite activar, probar y desactivar el sonido de notificaciones", async () => {
    const user = userEvent.setup();
    const playSpy = vi.spyOn(notificationSound, "playNotificationSound").mockReturnValue(true);
    const infoSpy = vi.spyOn(notify, "info");
    serveAuth();

    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure/cuenta?tab=preferencias");

    const soundSwitch = await screen.findByRole("switch", { name: "Sonido de notificaciones" }, TIMEOUT);
    expect(soundSwitch).not.toBeChecked();
    expect(screen.queryByRole("button", { name: "Probar" })).not.toBeInTheDocument();

    // Activar sonido: persiste, suena y muestra aviso + botón Probar
    await user.click(soundSwitch);
    expect(soundSwitch).toBeChecked();
    expect(store.getState().userConfig.notificationSound).toBe(true);
    expect(window.localStorage.getItem("gd.userConfig.notificationSound")).toBe("true");
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(playSpy).toHaveBeenCalledWith({ force: true });
    expect(infoSpy).toHaveBeenCalledWith("Sonido de notificaciones activado en este dispositivo.");

    // Probar sonido
    await user.click(screen.getByRole("button", { name: "Probar" }));
    expect(playSpy).toHaveBeenCalledTimes(2);
    expect(playSpy).toHaveBeenLastCalledWith({ force: true });
    expect(infoSpy).toHaveBeenCalledWith("Así sonarán tus nuevas notificaciones.");

    // Desactivar sonido: persiste sin volver a reproducir tono
    await user.click(soundSwitch);
    expect(soundSwitch).not.toBeChecked();
    expect(store.getState().userConfig.notificationSound).toBe(false);
    expect(window.localStorage.getItem("gd.userConfig.notificationSound")).toBe("false");
    expect(playSpy).toHaveBeenCalledTimes(2);
    expect(infoSpy).toHaveBeenCalledWith("Sonido de notificaciones desactivado en este dispositivo.");
    expect(screen.queryByRole("button", { name: "Probar" })).not.toBeInTheDocument();
  });

  test("Perfil enlaza a Seguridad y permite cambiar el correo propio con verificación OTP", async () => {
    const user = userEvent.setup();
    const backend = serveAuth({
      "GET /cuenta/perfil": { body: { status: 200, data: PERFIL } },
      "GET /cuenta/sesiones": { body: { status: 200, data: SESIONES } },
      "POST /cuenta/email/solicitar": ({ body }) => ({
        body: {
          status: 200,
          msg: "Enviamos un código de verificación a tu nuevo correo electrónico.",
          data: { email: body.email, expires_in_minutes: 15, cooldown_seconds: 30 },
        },
      }),
      "POST /cuenta/email/confirmar": {
        body: {
          status: 200,
          msg: "Correo electrónico actualizado. Se cerraron tus demás sesiones activas.",
          data: { ...PERFIL, email: "nuevo@example.com" },
          user: { id: 1, name: PERFIL.name, username: PERFIL.username, email: "nuevo@example.com" },
        },
      },
    });

    signIn({ is_owner: true, roles: ["owner"], user: { name: PERFIL.name, email: PERFIL.email } });
    renderRoute("/gedure/cuenta");

    // Desde Perfil se salta a Seguridad
    await user.click(await screen.findByRole("button", { name: "Cambiar correo" }, TIMEOUT));
    const emailInput = await screen.findByLabelText(/Nuevo correo electrónico/, {}, TIMEOUT);
    const emailForm = emailInput.closest("form");

    await user.type(emailInput, "Nuevo@Example.com");
    await user.type(within(emailForm).getByLabelText(/Contraseña actual/), "password123");
    await user.click(within(emailForm).getByRole("button", { name: "Enviar código" }));

    await waitFor(() => {
      const req = backend.calls.find((c) => c.method === "POST" && c.path === "/cuenta/email/solicitar");
      expect(req?.body).toEqual({
        email: "nuevo@example.com",
        current_password: "password123",
      });
    });

    // Paso 2: confirmar código de 6 dígitos
    const firstOtpBox = await screen.findByLabelText("Código de verificación: carácter 1 de 6");
    await user.click(firstOtpBox);
    await user.keyboard("abc234");
    await user.click(screen.getByRole("button", { name: "Confirmar cambio" }));

    await waitFor(() => {
      const confirm = backend.calls.find((c) => c.method === "POST" && c.path === "/cuenta/email/confirmar");
      expect(confirm?.body).toEqual({ otp: "ABC234" });
      expect(store.getState().auth.user.email).toBe("nuevo@example.com");
    });

    // Vuelve al paso 1
    expect(await screen.findByLabelText(/Nuevo correo electrónico/)).toBeInTheDocument();
  });
});
