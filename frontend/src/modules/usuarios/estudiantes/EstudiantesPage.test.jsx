import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveUsuarios } from "../test/usuariosBackend";

const TIMEOUT = { timeout: 8000 };
const FULL_OWNER_ACCESS = { permissions: {}, roles: ["owner"], is_owner: true };

describe("EstudiantesPage (/gedure/usuarios/estudiantes)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin usuarios.estudiante.show redirige a /gedure/no-perm", async () => {
    serveUsuarios();
    signIn({ permissions: { "usuarios.usuario.show": true }, roles: ["admin"] });
    const { router } = renderRoute("/gedure/usuarios/estudiantes");

    await screen.findByText(/No tienes permiso/i, {}, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("lista estudiantes activos por defecto, muestra representante principal y aviso Sin representante", async () => {
    serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    renderRoute("/gedure/usuarios/estudiantes");

    expect(await screen.findByText("Sofía Ramírez", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("María Gómez")).toBeInTheDocument();
    expect(screen.getByText("Mateo Castro")).toBeInTheDocument();
    expect(screen.getAllByText("Sin representante").length).toBeGreaterThanOrEqual(1);
    // Retirado no aparece por defecto
    expect(screen.queryByText("Diego Méndez")).not.toBeInTheDocument();
  });

  test("filtra por sin_representante y estado sincronizando la URL", async () => {
    serveUsuarios();
    signIn(FULL_OWNER_ACCESS);
    const user = userEvent.setup();
    const { router } = renderRoute("/gedure/usuarios/estudiantes");

    await screen.findByText("Sofía Ramírez", {}, TIMEOUT);

    await user.click(screen.getByRole("checkbox", { name: "Sin representante" }));

    await waitFor(() => {
      expect(router.state.location.search).toContain("sin_representante=1");
      expect(screen.queryByText("Sofía Ramírez")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Mateo Castro")).toBeInTheDocument();

    // Limpiar filtros restaura el listado
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(await screen.findByText("Sofía Ramírez")).toBeInTheDocument();
  });

  test("muestra LoadError con reintentar cuando falla la carga", async () => {
    serveUsuarios({
      "GET /estudiantes": { status: 500, body: { status: 500, msg: "Error" } },
    });
    signIn(FULL_OWNER_ACCESS);
    renderRoute("/gedure/usuarios/estudiantes");

    expect(await screen.findByText("No se pudo cargar el listado de estudiantes", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Reintentar/i })).toBeInTheDocument();
  });
});
