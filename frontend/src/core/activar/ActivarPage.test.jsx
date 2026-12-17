import { afterEach, describe, expect, test } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import store from "../../store";
import { renderRoute } from "../../test/renderRoute";
import { resetAuth, serveAuth } from "../../test/authBackend";

const TIMEOUT = { timeout: 8000 };
const VALID_TOKEN = "a".repeat(64);

describe("Activar cuenta (/auth/activar/:token)", () => {
  afterEach(resetAuth);

  test("token válido: valida datos obligatorios y contraseña, activa la cuenta y lleva al login sin abrir sesión", async () => {
    const backend = serveAuth({
      [`GET /auth/activacion/${VALID_TOKEN}`]: {
        body: {
          status: 200,
          data: { name: "Carlos Pérez", email: "c***s@example.com" },
        },
      },
      [`POST /auth/activacion/${VALID_TOKEN}`]: {
        body: {
          status: 200,
          msg: "Cuenta activada. Ya puedes iniciar sesión",
        },
      },
    });
    const user = userEvent.setup();
    const { router } = renderRoute(`/auth/activar/${VALID_TOKEN}`);

    await screen.findByRole("heading", { level: 1, name: "Activar cuenta" }, TIMEOUT);
    expect(screen.getByText(/Carlos Pérez/)).toBeInTheDocument();
    expect(screen.getByText(/c\*\*\*s@example\.com/)).toBeInTheDocument();

    // Validación en cliente: teléfono, sexo, dirección válida y contraseña obligatorios
    await user.type(screen.getByLabelText(/^Teléfono/), "12345");
    await user.type(screen.getByLabelText(/^Dirección/), "Casa");
    await user.type(screen.getByLabelText(/^Contraseña/), "corta");
    await user.type(screen.getByLabelText(/^Repite la contraseña/), "otra");
    await user.click(screen.getByRole("button", { name: "Activar cuenta" }));

    expect(await screen.findByText(/teléfono venezolano válido/)).toBeInTheDocument();
    expect(screen.getByText(/dirección válida/)).toBeInTheDocument();
    expect(screen.getByText("Debe tener al menos 8 caracteres")).toBeInTheDocument();
    expect(screen.getByText("Las contraseñas no coinciden")).toBeInTheDocument();
    expect(screen.getByText("Campo requerido")).toBeInTheDocument();
    expect(backend.calls.some((c) => c.method === "POST")).toBe(false);

    // Datos válidos -> normaliza teléfono y dirección, envía POST y navega a /auth
    await user.clear(screen.getByLabelText(/^Teléfono/));
    await user.type(screen.getByLabelText(/^Teléfono/), "04141234567");
    await user.click(screen.getByLabelText(/^Sexo/));
    await user.click(await screen.findByRole("option", { name: "Masculino" }));
    await user.clear(screen.getByLabelText(/^Dirección/));
    await user.type(screen.getByLabelText(/^Dirección/), "  Av.   Bolívar,   Turmero  ");
    await user.clear(screen.getByLabelText(/^Contraseña/));
    await user.clear(screen.getByLabelText(/^Repite la contraseña/));
    await user.type(screen.getByLabelText(/^Contraseña/), "MiClaveSegura123");
    await user.type(screen.getByLabelText(/^Repite la contraseña/), "MiClaveSegura123");
    await user.click(screen.getByRole("button", { name: "Activar cuenta" }));

    await screen.findByRole("heading", { level: 1, name: "Entrar a Gedure" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/auth");
    expect(store.getState().auth.apiKey).toBeNull();

    const postCall = backend.calls.find((c) => c.method === "POST" && c.path === `/auth/activacion/${VALID_TOKEN}`);
    expect(postCall?.body).toEqual({
      telefono: "0414-1234567",
      sexo: "M",
      direccion: "Av. Bolívar, Turmero",
      password: "MiClaveSegura123",
      password_confirmation: "MiClaveSegura123",
    });
  });

  test("410 (usado o caducado): muestra el mensaje del servidor y enlaza al login", async () => {
    const msg = "El enlace de activación caducó. Pide a la administración del colegio que te envíe otro";
    serveAuth({
      [`GET /auth/activacion/${VALID_TOKEN}`]: {
        status: 410,
        body: { status: 410, msg },
      },
    });

    renderRoute(`/auth/activar/${VALID_TOKEN}`);

    await screen.findByRole("heading", { level: 1, name: "Enlace no disponible" }, TIMEOUT);
    expect(screen.getByText(msg)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a iniciar sesión" })).toHaveAttribute("href", "/auth");
    expect(screen.getByRole("link", { name: "¿Necesitas recuperar tu contraseña?" })).toHaveAttribute(
      "href",
      "/auth/forgot-password",
    );
  });

  test("404 (token desconocido): informa que el enlace no es válido", async () => {
    serveAuth({
      "GET /auth/activacion/invalido": {
        status: 404,
        body: { status: 404, msg: "El enlace de activación no es válido" },
      },
    });

    renderRoute("/auth/activar/invalido");

    await screen.findByRole("heading", { level: 1, name: "Enlace no válido" }, TIMEOUT);
    expect(screen.getByText("El enlace de activación no es válido")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a iniciar sesión" })).toHaveAttribute("href", "/auth");
  });
});
