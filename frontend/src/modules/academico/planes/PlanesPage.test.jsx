import { afterEach, describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveAcademico } from "../test/academicoBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_PLANES = {
  permissions: {
    "academico.plan.show": true,
    "academico.plan.create": true,
    "academico.plan.update": true,
    "academico.plan.destroy": true,
  },
  roles: ["admin"],
};

describe("PlanesPage (/gedure/academico/planes)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin academico.plan.show redirige a /gedure/no-perm", async () => {
    serveAcademico();
    signIn({ permissions: {} });
    const { router } = renderRoute("/gedure/academico/planes");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("lista planes, permite crear una mención y generar los 6 grados en un plan vacío", async () => {
    serveAcademico();
    signIn(ADMIN_PLANES);
    const user = userEvent.setup();
    renderRoute("/gedure/academico/planes");

    await screen.findByRole("heading", { level: 2, name: "Educación Primaria" }, TIMEOUT);
    expect(screen.getByRole("heading", { level: 2, name: "Telemática" })).toBeInTheDocument();

    // Abrir Primaria (sin grados) y usar plantilla 1.º–6.º
    await user.click(screen.getByRole("heading", { level: 2, name: "Educación Primaria" }));
    const panel = await screen.findByRole("dialog", { name: "Educación Primaria" });
    await user.click(within(panel).getByRole("button", { name: "Generar grados 1.º–6.º" }));

    expect(await within(panel).findByText("1.º Grado")).toBeInTheDocument();
    expect(within(panel).getByText("6.º Grado")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Cerrar panel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    // Crear nueva mención Contabilidad
    await user.click(screen.getByRole("button", { name: "Nuevo plan" }));
    const createDialog = await screen.findByRole("dialog", { name: "Nuevo plan de estudio" });
    await user.type(within(createDialog).getByLabelText(/^Nombre del plan o mención/), "Contabilidad");
    await user.type(within(createDialog).getByLabelText(/^Código del ministerio/), "31060");
    await user.click(within(createDialog).getByRole("button", { name: "Crear plan" }));

    expect(await screen.findByRole("dialog", { name: "Contabilidad" })).toBeInTheDocument();
  });

  test("permite editar el pensum de un grado añadiendo una materia del catálogo", async () => {
    serveAcademico();
    signIn(ADMIN_PLANES);
    const user = userEvent.setup();
    renderRoute("/gedure/academico/planes?plan=2");

    const panel = await screen.findByRole("dialog", { name: "Telemática" }, TIMEOUT);
    await user.click(within(panel).getByRole("button", { name: "Pensum" }));

    const editor = await screen.findByRole("dialog", { name: /Pensum · 1\.er Año/ });
    expect(within(editor).getByText("Matemática")).toBeInTheDocument();

    const combo = within(editor).getByLabelText("Añadir materia al pensum");
    await user.click(combo);
    await user.click(await screen.findByRole("option", { name: /PROG1 · Programación I/ }));

    expect(within(editor).getByText("Programación I")).toBeInTheDocument();
    expect(combo).toHaveValue("");
    await user.click(within(editor).getByRole("button", { name: "Guardar pensum" }));

    await waitFor(() => expect(screen.queryByRole("dialog", { name: /Pensum · 1\.er Año/ })).not.toBeInTheDocument());
    expect(await within(panel).findByText("2 materias en el pensum")).toBeInTheDocument();
  });

  test("pestaña Catálogo de materias permite buscar, crear y eliminar una materia sin uso", async () => {
    serveAcademico();
    signIn(ADMIN_PLANES);
    const user = userEvent.setup();
    renderRoute("/gedure/academico/planes");

    await screen.findByRole("heading", { level: 1, name: "Planes y materias" }, TIMEOUT);
    await user.click(screen.getByRole("tab", { name: "Catálogo de materias" }));

    expect(await screen.findByText("Programación I")).toBeInTheDocument();
    expect(screen.getByText("Pasantía Profesional")).toBeInTheDocument();

    // Crear nueva materia
    await user.click(screen.getByRole("button", { name: "Nueva materia" }));
    const panel = await screen.findByRole("dialog", { name: "Nueva materia" });
    await user.type(within(panel).getByLabelText(/^Código/), "cast");
    await user.type(within(panel).getByLabelText(/^Nombre completo/), "Castellano");
    await user.type(within(panel).getByLabelText(/^Nombre corto/), "Cast.");
    await user.click(within(panel).getByRole("button", { name: "Crear materia" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await screen.findByText("Castellano")).toBeInTheDocument();

    // Eliminar materia sin uso
    await user.click(screen.getByRole("button", { name: "Eliminar Castellano" }));
    const confirm = await screen.findByRole("dialog", { name: "Eliminar Castellano" });
    await user.click(within(confirm).getByRole("button", { name: "Eliminar" }));

    await waitFor(() => expect(screen.queryByText("Castellano")).not.toBeInTheDocument());
  });
});
