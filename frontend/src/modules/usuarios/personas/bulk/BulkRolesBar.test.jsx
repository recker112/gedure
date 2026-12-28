import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../../test/renderRoute";
import { resetAuth, signIn } from "../../../../test/authBackend";
import { USUARIOS_FIXTURE, serveUsuarios } from "../../test/usuariosBackend";

const TIMEOUT = { timeout: 8000 };
const OWNER_SESSION = { permissions: {}, roles: ["owner"], is_owner: true };

describe("BulkRolesBar y BulkRolesDialog (roles en bloque)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("selecciona filas elegibles, envía POST /usuarios/roles/bloque y maneja fallos parciales", async () => {
    const backend = serveUsuarios({
      "POST /usuarios/roles/bloque": ({ body }) => ({
        body: {
          status: 200,
          msg: "Asignado a 1; 1 no se pudo actualizar",
          data: {
            updated: USUARIOS_FIXTURE.filter((u) => u.id === 2),
            failed: [{ id: 3, status: 403, msg: "No puedes conceder permisos que no tienes" }],
          },
        },
        sent: body,
      }),
    });
    signIn(OWNER_SESSION);
    const user = userEvent.setup();
    renderRoute("/gedure/usuarios");

    await screen.findByText("María Gómez", {}, TIMEOUT);

    // El actor (id=1, Owner Principal) tiene su casilla deshabilitada
    expect(screen.getByRole("checkbox", { name: "Seleccionar a Owner Principal" })).toBeDisabled();

    await user.click(screen.getByRole("checkbox", { name: "Seleccionar a María Gómez" }));
    await user.click(screen.getByRole("checkbox", { name: "Seleccionar a Carlos Pérez" }));

    const bar = screen.getByRole("region", { name: "Acciones en bloque" });
    expect(within(bar).getByText("2 personas seleccionadas")).toBeInTheDocument();

    await user.click(within(bar).getByRole("button", { name: "Cambiar roles" }));

    const dialog = await screen.findByRole("dialog", { name: /Cambiar roles en bloque/ });
    // Owner nunca aparece en el diálogo de bloque
    expect(within(dialog).queryByRole("checkbox", { name: /Owner/ })).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("checkbox", { name: "Añadir Profesor" }));
    await user.click(within(dialog).getByRole("button", { name: "Aplicar cambios" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const call = backend.calls.find((c) => c.method === "POST" && c.path === "/usuarios/roles/bloque");
    expect(call.body).toEqual({ user_ids: [2, 3], add: ["profesor"] });

    // Solo queda seleccionada la persona fallida (Carlos Pérez) con su motivo visible
    expect(screen.getByText("1 persona seleccionada")).toBeInTheDocument();
    expect(screen.getByText("1 persona no se pudo actualizar")).toBeInTheDocument();
    expect(screen.getByText(/No puedes conceder permisos que no tienes/)).toBeInTheDocument();
  });
});
