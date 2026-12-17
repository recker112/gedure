import { afterEach, describe, expect, test } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveUsuarios } from "../test/usuariosBackend";

const TIMEOUT = { timeout: 8000 };
const ADMIN_ACCESS = { permissions: { "usuarios.usuario.show": true }, roles: ["admin"] };

describe("UsuarioPanel (ficha de solo lectura)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("pestañas Acceso (roles + permisos heredados/directos), Seguridad e Historial con cursor", async () => {
    serveUsuarios();
    signIn(ADMIN_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=2");

    const dialog = await screen.findByRole("dialog", { name: "María Gómez" }, TIMEOUT);

    // Pestaña Acceso
    await user.click(within(dialog).getByRole("tab", { name: "Acceso" }));
    expect(await within(dialog).findByText("Administración")).toBeInTheDocument();
    expect(within(dialog).getByText("Representante")).toBeInTheDocument();
    expect(within(dialog).getAllByText("Por Administración").length).toBeGreaterThanOrEqual(1);
    expect(within(dialog).getByText("Directo")).toBeInTheDocument();
    expect(within(dialog).getByText(/Directo \(redundante/)).toBeInTheDocument();

    // Pestaña Seguridad (cuenta activa)
    await user.click(within(dialog).getByRole("tab", { name: "Seguridad" }));
    expect(within(dialog).getByText("Cuenta activa")).toBeInTheDocument();

    // Pestaña Historial + botón Cargar más (cursor)
    await user.click(within(dialog).getByRole("tab", { name: "Historial" }));
    expect(await within(dialog).findByText("Inició sesión")).toBeInTheDocument();
    expect(within(dialog).getByText("Se agregó el rol Administración")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Cargar más" }));
    expect(await within(dialog).findByText("Cuenta creada")).toBeInTheDocument();
  });

  test("cuenta Owner muestra aviso de acceso total en la pestaña Acceso", async () => {
    serveUsuarios();
    signIn(ADMIN_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=1");

    const dialog = await screen.findByRole("dialog", { name: "Owner Principal" }, TIMEOUT);
    await user.click(within(dialog).getByRole("tab", { name: "Acceso" }));
    expect(within(dialog).getByText("Acceso total como Owner")).toBeInTheDocument();
  });

  test("cuenta suspendida muestra su motivo y autor en Seguridad", async () => {
    serveUsuarios();
    signIn(ADMIN_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios?id=4");

    const dialog = await screen.findByRole("dialog", { name: "Lucía Rojas" }, TIMEOUT);
    await user.click(within(dialog).getByRole("tab", { name: "Seguridad" }));
    expect(within(dialog).getByText("Cuenta suspendida")).toBeInTheDocument();
    expect(within(dialog).getByText(/Revisión administrativa/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Owner Principal/)).toBeInTheDocument();
  });

  test("muestra estado de no encontrada ante 404 en ?id=", async () => {
    serveUsuarios();
    signIn(ADMIN_ACCESS);
    renderRoute("/gedure/usuarios?id=999");

    const dialog = await screen.findByRole("dialog", { name: "Persona no encontrada" }, TIMEOUT);
    expect(within(dialog).getByText("No se encontró esta persona")).toBeInTheDocument();
  });
});
