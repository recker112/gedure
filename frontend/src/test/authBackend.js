import { act, cleanup } from "@testing-library/react";

import store from "../store";
import { logoutApp, updateAuth, updateUserData } from "../store/reducers/auth/authReducer";
import { writeStorage } from "../components/utils/storage";
import { resetSitePreference } from "../router/sessionLoaders";
import { mockRoutes } from "./mockFetch";

/** Usuario de prueba (el del DatabaseSeeder del backend). */
export const USER = { id: 1, name: "Administrador", username: "12345678", email: "owner@example.com" };

export const TEMP_KEY = "1|gedure_temporal";
export const FULL_KEY = "2|gedure_definitivo";

/**
 * Payload de sesión del backend (login, 2fa y relogin). Con el token temporal
 * del 2FA el acceso llega vacío (`permissions: {}`, `roles: []`, `is_owner: false`).
 */
export const sessionPayload = ({
  token_can = [],
  apiKey,
  permissions = {},
  roles = [],
  is_owner = false,
  webpush_server = null,
} = {}) => ({
  status: 200,
  msg: "Inicio de sesión",
  user: USER,
  token_can,
  permissions,
  roles,
  is_owner,
  webpush_server,
  ...(apiKey ? { apiKey } : {}),
});

/**
 * Backend de auth simulado con respuestas correctas por defecto. `overrides`
 * sustituye rutas (`"POST /auth/2fa": { status: 422, body }`).
 */
export function serveAuth(overrides = {}) {
  return mockRoutes({
    "POST /auth/login": ({ body }) => ({
      body: sessionPayload({ token_can: body?.remember ? ["2fa_required", "remember_me"] : ["2fa_required"], apiKey: TEMP_KEY }),
    }),
    "POST /auth/2fa": { body: sessionPayload({ token_can: [], apiKey: FULL_KEY }) },
    "POST /auth/2fa/resend": { body: { status: 200, msg: "Código de seguridad reenviado" } },
    // El relogin responde según el token: el temporal sigue en el paso del 2FA.
    "POST /auth/relogin": ({ headers }) => ({
      body: sessionPayload({ token_can: headers.get("authorization") === `Bearer ${TEMP_KEY}` ? ["2fa_required"] : [] }),
    }),
    "POST /auth/logout": { body: { status: 200, msg: "Sesión cerrada" } },
    "POST /auth/security/email/send": {
      body: { status: 200, msg: "Si los datos corresponden a una cuenta, recibirás un código de seguridad en su correo" },
    },
    "POST /auth/security/password/update": { body: { status: 200, msg: "Contraseña actualizada correctamente" } },
    "GET /publico/noticias": {
      body: {
        status: 200,
        data: [],
        meta: { current_page: 1, last_page: 1, per_page: 12, total: 0, from: null, to: null },
      },
    },
    "GET /publico/preseleccion/activa": {
      body: { status: 200, data: null },
    },
    "GET /comunicacion/cartelera/comunicados": {
      body: {
        status: 200,
        data: [],
        meta: { current_page: 1, last_page: 1, per_page: 12, total: 0, from: null, to: null },
      },
    },
    "GET /comunicacion/cartelera/noticias": {
      body: {
        status: 200,
        data: [],
        meta: { current_page: 1, last_page: 1, per_page: 12, total: 0, from: null, to: null },
      },
    },
    "PUT /cuenta/tours": { body: { status: 200, msg: "Guías actualizadas.", tours: {} } },
    "DELETE /cuenta/tours": { body: { status: 200, msg: "Se reiniciaron tus guías interactivas.", tours: {} } },
    "GET /cuenta/perfil": {
      body: {
        status: 200,
        data: {
          ...USER,
          telefono: null,
          direccion: null,
          sexo: null,
          password_changed_at: null,
          last_login_at: null,
          roles: [],
        },
      },
    },
    "GET /cuenta/sesiones": {
      body: {
        status: 200,
        data: [],
      },
    },
    "GET /cuenta/notificaciones": {
      body: {
        status: 200,
        data: [],
      },
    },
    "PUT /cuenta/notificaciones": {
      body: {
        status: 200,
        msg: "Preferencias de notificaciones actualizadas.",
        data: [],
      },
    },
    "POST /webpush/subscribe": {
      body: {
        status: 200,
        msg: "Suscrito al servicio de notificaciones push.",
      },
    },
    "POST /webpush/unsubscribe": {
      body: {
        status: 200,
        msg: "Suscripción push eliminada.",
      },
    },
    ...overrides,
  });
}

/**
 * Sesión ya iniciada en el store (como tras el login o el relogin). Acepta el
 * acceso: `signIn({ permissions: { "usuarios.usuario.show": true } })`,
 * `signIn({ is_owner: true })`.
 */
export function signIn({
  apiKey = FULL_KEY,
  token_can = [],
  remember = false,
  permissions = {},
  roles = [],
  is_owner = false,
  user = {},
  webpush_server = null,
} = {}) {
  act(() => {
    writeStorage("auth.apiKey", apiKey, remember);
    store.dispatch(
      updateUserData({
        user: { ...USER, ...user },
        apiKey,
        token_can,
        permissions,
        roles,
        is_owner,
        webpush_server,
      }),
    );
    store.dispatch(updateAuth(true));
  });
}

/** Deja el store y el storage sin sesión (para afterEach). */
export function resetAuth() {
  // Desmontar el árbol antes de limpiar auth/RTK Query: el afterEach del
  // describe corre antes que cleanup() de setupTests.js y, con la página aún
  // montada, resetApiState() puede disparar refetches contra el mock anterior.
  cleanup();
  act(() => {
    store.dispatch(logoutApp());
  });
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetSitePreference();
}
