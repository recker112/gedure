import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveUsuarios } from "../test/usuariosBackend";

const TIMEOUT = { timeout: 8000 };
const ADMIN_ACCESS = { permissions: { "usuarios.usuario.show": true }, roles: ["admin"] };

describe("UsuariosPage (/gedure/usuarios)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin el permiso usuarios.usuario.show redirige a /gedure/no-perm", async () => {
    serveUsuarios();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/usuarios");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra el listado de personas actuales, roles (+N) y abre la ficha al seleccionar", async () => {
    serveUsuarios();
    signIn(ADMIN_ACCESS);
    const user = userEvent.setup();
    const { router } = renderRoute("/gedure/usuarios");

    await screen.findByRole("heading", { level: 1, name: "Personas" }, TIMEOUT);
    expect(await screen.findByText("María Gómez")).toBeInTheDocument();
    expect(screen.getByText("Carlos Pérez")).toBeInTheDocument();
    expect(screen.getByText("+1")).toBeInTheDocument();
    // Las bajas no salen en el filtro por defecto ("actuales")
    expect(screen.queryByText("Pedro Salas")).not.toBeInTheDocument();

    await user.click(screen.getByText("María Gómez"));

    const dialog = await screen.findByRole("dialog", { name: "María Gómez" });
    expect(router.state.location.search).toContain("id=2");
    expect(within(dialog).getByText("maria@example.com")).toBeInTheDocument();
    expect(within(dialog).getByText("0414-5556677")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Cerrar ficha" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(router.state.location.search).not.toContain("id=");
  });

  test("abre directamente una ficha por ?id= aunque la cuenta esté de baja", async () => {
    serveUsuarios();
    signIn(ADMIN_ACCESS);
    renderRoute("/gedure/usuarios?id=5");

    const dialog = await screen.findByRole("dialog", { name: "Pedro Salas" }, TIMEOUT);
    expect(within(dialog).getByText("De baja")).toBeInTheDocument();
  });

  test("filtra por estado y búsqueda sincronizados en la URL y permite limpiar filtros", async () => {
    serveUsuarios();
    signIn(ADMIN_ACCESS);
    const user = userEvent.setup();
    const { router } = renderRoute("/gedure/usuarios");

    await screen.findByText("María Gómez", {}, TIMEOUT);

    const search = screen.getByLabelText("Buscar personas");
    await user.type(search, "Lucía");

    await waitFor(() => expect(router.state.location.search).toContain("q=Luc"), TIMEOUT);
    await waitFor(() => expect(screen.queryByText("María Gómez")).not.toBeInTheDocument(), TIMEOUT);
    expect(screen.getByText("Lucía Rojas")).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "no-existe-nadie");
    expect(await screen.findByText("Ninguna persona coincide con los filtros", {}, TIMEOUT)).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Limpiar filtros" })[0]);
    await waitFor(() => expect(router.state.location.search).toBe(""));
    expect(await screen.findByText("María Gómez")).toBeInTheDocument();
  });

  test("muestra LoadError cuando falla el listado y reintenta al pulsar Reintentar", async () => {
    let fail = true;
    const base = serveUsuarios({
      "GET /usuarios": () => {
        if (fail) return { status: 500, body: { message: "Server Error" } };
        return {
          body: {
            status: 200,
            data: [],
            meta: { current_page: 1, last_page: 1, per_page: 25, total: 0, from: null, to: null },
          },
        };
      },
    });
    signIn(ADMIN_ACCESS);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios");

    expect(await screen.findByText("No se pudo cargar el listado de personas", {}, TIMEOUT)).toBeInTheDocument();

    fail = false;
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Aún no hay personas registradas")).toBeInTheDocument();
    expect(base.calls.filter((c) => c.path === "/usuarios").length).toBeGreaterThanOrEqual(2);
  });
});
