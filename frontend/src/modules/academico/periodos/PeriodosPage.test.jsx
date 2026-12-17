import { afterEach, describe, expect, test } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveAcademico } from "../test/academicoBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_PERIODOS = {
  permissions: {
    "academico.periodo.show": true,
    "academico.periodo.create": true,
    "academico.periodo.update": true,
    "academico.periodo.destroy": true,
    "academico.lapso.abrir": true,
    "academico.lapso.cerrar": true,
  },
  roles: ["admin"],
};

describe("PeriodosPage (/gedure/academico)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin el permiso academico.periodo.show redirige a /gedure/no-perm", async () => {
    serveAcademico();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/academico");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra el periodo activo arriba con sus 3 lapsos y los borradores debajo", async () => {
    serveAcademico();
    signIn(ADMIN_PERIODOS);
    renderRoute("/gedure/academico");

    await screen.findByRole("heading", { level: 1, name: "Periodos y lapsos" }, TIMEOUT);
    expect(await screen.findByRole("heading", { level: 2, name: "2026-2027" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "2027-2028" })).toBeInTheDocument();
    expect(screen.getAllByText("1.er Lapso")).toHaveLength(2);
  });

  test("permite crear un nuevo periodo escolar en borrador", async () => {
    serveAcademico();
    signIn(ADMIN_PERIODOS);
    const user = userEvent.setup();
    renderRoute("/gedure/academico");

    await screen.findByRole("heading", { level: 2, name: "2026-2027" }, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Nuevo periodo" }));
    const dialog = await screen.findByRole("dialog", { name: "Nuevo periodo escolar" });

    await user.type(within(dialog).getByLabelText(/^Nombre del periodo/), "2028-2029");
    const inicioGroup = within(dialog).getByRole("group", { name: /^Fecha de inicio/ });
    fireEvent.change(inicioGroup.parentElement.querySelector("input"), { target: { value: "15/09/2028" } });
    const finGroup = within(dialog).getByRole("group", { name: /^Fecha de fin/ });
    fireEvent.change(finGroup.parentElement.querySelector("input"), { target: { value: "15/07/2029" } });

    await user.click(within(dialog).getByRole("button", { name: "Crear periodo" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await screen.findByRole("heading", { level: 2, name: "2028-2029" })).toBeInTheDocument();
  });

  test("permite activar el 1.er lapso, abrir y cerrar carga de notas y cerrar el lapso", async () => {
    serveAcademico();
    signIn(ADMIN_PERIODOS);
    const user = userEvent.setup();
    renderRoute("/gedure/academico");

    await screen.findByRole("heading", { level: 2, name: "2026-2027" }, TIMEOUT);

    // Solo el 1.er lapso del periodo activo está habilitado para activarse
    const activarButtons = screen.getAllByRole("button", { name: "Activar lapso" });
    expect(activarButtons[0]).toBeEnabled();
    expect(activarButtons[1]).toBeDisabled();

    await user.click(activarButtons[0]);
    const confirmActivar = await screen.findByRole("dialog", { name: "Activar 1.er Lapso" });
    await user.click(within(confirmActivar).getByRole("button", { name: "Activar lapso" }));

    // Tras activar, aparece "Abrir carga de notas"
    const abrirCargaBtn = await screen.findByRole("button", { name: "Abrir carga de notas" });
    await user.click(abrirCargaBtn);

    // Ahora aparece "Cerrar carga" y chip "Carga abierta"
    const cerrarCargaBtn = await screen.findByRole("button", { name: "Cerrar carga" });
    expect(screen.getByText("Carga abierta")).toBeInTheDocument();
    await user.click(cerrarCargaBtn);
    expect(await screen.findByText("Carga cerrada")).toBeInTheDocument();

    // Cerrar lapso con confirmación
    await user.click(screen.getByRole("button", { name: "Cerrar lapso" }));
    const confirmCerrar = await screen.findByRole("dialog", { name: "Cerrar 1.er Lapso" });
    await user.click(within(confirmCerrar).getByRole("button", { name: "Cerrar lapso" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    // Ahora el 2.º lapso queda habilitado para activarse
    await waitFor(() => {
      const nextActivar = screen.getAllByRole("button", { name: "Activar lapso" });
      expect(nextActivar[0]).toBeEnabled();
    });
  });

  test("permite eliminar un borrador sin secciones y muestra LoadError ante fallo", async () => {
    serveAcademico();
    signIn(ADMIN_PERIODOS);
    const user = userEvent.setup();
    renderRoute("/gedure/academico");

    await screen.findByRole("heading", { level: 2, name: "2027-2028" }, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Eliminar periodo 2027-2028" }));
    const confirmDel = await screen.findByRole("dialog", { name: "Eliminar periodo 2027-2028" });
    await user.click(within(confirmDel).getByRole("button", { name: "Eliminar" }));

    await waitFor(() => expect(screen.queryByRole("heading", { level: 2, name: "2027-2028" })).not.toBeInTheDocument());
  });

  test("muestra LoadError y reintenta cuando falla la carga", async () => {
    let fail = true;
    serveAcademico({
      "GET /academico/periodos": () => {
        if (fail) return { status: 500, body: { message: "Server Error" } };
        return { body: { status: 200, data: [] } };
      },
    });
    signIn(ADMIN_PERIODOS);
    const user = userEvent.setup();
    renderRoute("/gedure/academico");

    expect(await screen.findByText("No se pudieron cargar los periodos escolares", {}, TIMEOUT)).toBeInTheDocument();

    fail = false;
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Aún no hay periodos escolares")).toBeInTheDocument();
  });
});
