import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveAcademico } from "../test/academicoBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_ACADEMICO = {
  permissions: {
    "academico.periodo.show": true,
    "academico.plan.show": true,
    "academico.seccion.show": true,
    "academico.seccion.create": true,
    "academico.seccion.update": true,
    "academico.seccion.destroy": true,
    "academico.inscripcion.show": true,
    "academico.inscripcion.create": true,
    "academico.inscripcion.update": true,
    "academico.inscripcion.destroy": true,
    "usuarios.show": true,
    "estudiantes.show": true,
  },
  roles: ["admin"],
};

const PROFESOR_ACOTADO = {
  permissions: {
    "academico.seccion.show": true,
  },
  roles: ["profesor"],
};

describe("SeccionPage (/gedure/academico/secciones/:id)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("profesor ve su sección en modo lectura y recibe acceso denegado en sección ajena (403)", async () => {
    serveAcademico();
    signIn(PROFESOR_ACOTADO);
    const user = userEvent.setup();

    renderRoute("/gedure/academico/secciones/401");

    await screen.findByRole("heading", { level: 1, name: "1.er Año A · Telemática" }, TIMEOUT);
    expect(screen.getByText("Zapata, Lucía")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Inscribir estudiantes" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Datos" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Profesores/ }));
    expect(await screen.findByText("Programación I")).toBeInTheDocument();
    expect(screen.getAllByText("Prof. Ana Gómez").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  test("muestra mensaje claro cuando el backend responde 403 en una sección ajena", async () => {
    serveAcademico({
      "GET /academico/secciones/{id}": () => ({
        status: 403,
        body: { status: 403, msg: "No autorizado" },
      }),
    });
    signIn(PROFESOR_ACOTADO);

    renderRoute("/gedure/academico/secciones/999");

    await screen.findByText("No tienes acceso a esta sección", {}, TIMEOUT);
  });

  test("inscribe estudiantes en bloque y ordena la lista alfabéticamente A–Z", async () => {
    serveAcademico();
    signIn(ADMIN_ACADEMICO);
    const user = userEvent.setup();

    renderRoute("/gedure/academico/secciones/401");

    await screen.findByRole("heading", { level: 1, name: "1.er Año A · Telemática" }, TIMEOUT);

    await user.click(screen.getByRole("button", { name: "Inscribir estudiantes" }));
    const panel = await screen.findByRole("dialog", { name: "Inscribir estudiantes" });

    expect(await within(panel).findByText("Alvarado, Andrés")).toBeInTheDocument();
    await user.click(within(panel).getByRole("checkbox", { name: "Seleccionar a Alvarado, Andrés" }));
    await user.click(within(panel).getByRole("checkbox", { name: "Seleccionar a Brito, Sofía" }));
    await user.click(within(panel).getByRole("button", { name: "Inscribir" }));

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Inscribir estudiantes" })).not.toBeInTheDocument());
    expect(await screen.findByText("Alvarado, Andrés")).toBeInTheDocument();
    expect(screen.getByText("Brito, Sofía")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ordenar lista A–Z" }));

    await waitFor(() => {
      const rows = screen.getAllByRole("row").slice(1);
      expect(within(rows[0]).getByText("Alvarado, Andrés")).toBeInTheDocument();
      expect(within(rows[0]).getByText("1")).toBeInTheDocument();
      expect(within(rows[2]).getByText("Zapata, Lucía")).toBeInTheDocument();
      expect(within(rows[2]).getByText("3")).toBeInTheDocument();
    });
  });

  test("permite asignar profesores por materia usando el borrador y SaveBar", async () => {
    serveAcademico();
    signIn(ADMIN_ACADEMICO);
    const user = userEvent.setup();

    renderRoute("/gedure/academico/secciones/401?tab=profesores");

    await screen.findByText("Programación I", {}, TIMEOUT);

    const combo = screen.getByLabelText("Profesor para Programación I");
    await user.click(combo);
    await user.click(await screen.findByRole("option", { name: /Prof\. Carlos Ruiz/ }));

    const saveBar = await screen.findByRole("region", { name: "Cambios pendientes" });
    await user.click(within(saveBar).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(screen.queryByRole("region", { name: "Cambios pendientes" })).not.toBeInTheDocument());
    expect(screen.getByRole("tab", { name: "Profesores (2/2)" })).toBeInTheDocument();
  });

  test("registra materias pendientes en Media Técnica y alerta cuando supera 2 activas", async () => {
    serveAcademico();
    signIn(ADMIN_ACADEMICO);
    const user = userEvent.setup();

    renderRoute("/gedure/academico/secciones/401");

    await screen.findByText("Zapata, Lucía", {}, TIMEOUT);
    await user.click(screen.getByRole("button", { name: "Materias pendientes de Zapata, Lucía" }));

    const dialog = await screen.findByRole("dialog", { name: /Materias pendientes · Zapata, Lucía/ });

    const addPendiente = async (optionRegex) => {
      const matInput = within(dialog).getByLabelText(/^Materia/);
      await user.click(matInput);
      await user.click(await screen.findByRole("option", { name: optionRegex }));
      await user.click(within(dialog).getByRole("combobox", { name: "Año de origen" }));
      await user.click(await screen.findByRole("option", { name: "1.er Año" }));
      await user.click(within(dialog).getByRole("button", { name: "Agregar pendiente" }));
    };

    await addPendiente(/MAT · Matemática/);
    expect(await within(dialog).findByText("Matemática")).toBeInTheDocument();

    await addPendiente(/PROG1 · Programación I/);
    expect(await within(dialog).findByText("Programación I")).toBeInTheDocument();

    await addPendiente(/PAS · Pasantía Profesional/);
    expect(await within(dialog).findByText("Pasantía Profesional")).toBeInTheDocument();
    expect(await within(dialog).findByText(/acumula 3 materias pendientes activas/)).toBeInTheDocument();
  });
});
