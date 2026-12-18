import { afterEach, describe, expect, test, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveAcademico } from "../test/academicoBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_SECCIONES = {
  permissions: {
    "academico.periodo.show": true,
    "academico.plan.show": true,
    "academico.seccion.show": true,
    "academico.seccion.create": true,
    "academico.seccion.update": true,
    "academico.seccion.destroy": true,
    "usuarios.show": true,
  },
  roles: ["admin"],
};

const PROFESOR_ACOTADO = {
  permissions: {
    "academico.seccion.show": true,
  },
  roles: ["profesor"],
};

describe("SeccionesPage (/gedure/academico/secciones)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin academico.seccion.show redirige a /gedure/no-perm", async () => {
    serveAcademico();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/academico/secciones");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("vista acotada de profesor muestra sus secciones sin pedir periodos ni planes", async () => {
    const periodosSpy = vi.fn(() => ({ status: 403, body: { status: 403, msg: "Forbidden" } }));
    const planesSpy = vi.fn(() => ({ status: 403, body: { status: 403, msg: "Forbidden" } }));

    serveAcademico({
      "GET /academico/periodos": periodosSpy,
      "GET /academico/planes-estudio": planesSpy,
    });
    signIn(PROFESOR_ACOTADO);

    renderRoute("/gedure/academico/secciones");

    await screen.findByRole("heading", { level: 1, name: "Mis secciones" }, TIMEOUT);
    expect(await screen.findByRole("heading", { level: 2, name: "1.er Año A" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nueva sección" })).not.toBeInTheDocument();
    expect(periodosSpy).not.toHaveBeenCalled();
    expect(planesSpy).not.toHaveBeenCalled();
  });

  test("admin lista secciones y puede crear una nueva sección", async () => {
    serveAcademico();
    signIn(ADMIN_SECCIONES);
    const user = userEvent.setup();
    const { router } = renderRoute("/gedure/academico/secciones");

    await screen.findByRole("heading", { level: 1, name: "Secciones" }, TIMEOUT);
    expect(await screen.findByRole("heading", { level: 2, name: "1.er Año A" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Nueva sección" }));
    const panel = await screen.findByRole("dialog", { name: "Nueva sección" });

    // Seleccionar plan Telemática (que tiene grados)
    await user.click(within(panel).getByRole("combobox", { name: "Plan de estudio" }));
    await user.click(await screen.findByRole("option", { name: "Telemática" }));

    const letraInput = within(panel).getByLabelText(/^Letra/);
    await user.clear(letraInput);
    await user.type(letraInput, "b");
    await user.type(within(panel).getByLabelText(/^Código/), "1b-tel");

    await user.click(within(panel).getByRole("button", { name: "Crear sección" }));

    await screen.findByRole("heading", { level: 1, name: /1\.er Año B · Telemática/ }, TIMEOUT);
    expect(router.state.location.pathname).toMatch(/^\/gedure\/academico\/secciones\/\d+$/);
  });

  test("permite copiar secciones desde el periodo activo hacia un periodo borrador", async () => {
    serveAcademico();
    signIn(ADMIN_SECCIONES);
    const user = userEvent.setup();

    renderRoute("/gedure/academico/secciones?periodo=3");

    await screen.findByText("No hay secciones para este filtro", {}, TIMEOUT);
    await user.click(screen.getAllByRole("button", { name: "Copiar de otro periodo" })[0]);

    const dialog = await screen.findByRole("dialog", { name: /Copiar secciones hacia 2027-2028/ });
    await user.click(within(dialog).getByRole("button", { name: "Copiar secciones" }));

    expect(await screen.findByRole("heading", { level: 2, name: "1.er Año A" }, TIMEOUT)).toBeInTheDocument();
  });
});
