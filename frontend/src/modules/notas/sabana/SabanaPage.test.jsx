import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { serveNotas } from "../test/notasBackend";
import SabanaTable from "./SabanaTable";

const TIMEOUT = { timeout: 8000 };

const ADMIN_NOTAS = {
  permissions: {
    "notas.nota.show": true,
    "notas.nota.update": true,
    "notas.revision.update": true,
    "notas.sabana.exportar": true,
  },
  roles: ["admin"],
};

describe("SabanaPage (/gedure/notas/secciones/:seccionId/sabana)", () => {
  afterEach(() => {
    resetAuth();
    vi.restoreAllMocks();
  });

  test("Media Técnica: muestra la sábana consolidada, permite exportar Excel y registrar revisión + momento pendiente", async () => {
    const exportSpy = vi.fn(() => ({
      status: 200,
      headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
      body: "PK-XLSX",
    }));

    serveNotas(
      { "GET /notas/secciones/{seccionId}/sabana/exportar": exportSpy },
      { puedeEditar: true },
    );
    signIn(ADMIN_NOTAS);
    const user = userEvent.setup();

    renderRoute("/gedure/notas/secciones/10/sabana");

    await screen.findByRole("heading", { level: 1, name: "1.er Año A" }, TIMEOUT);
    expect(screen.getByRole("table", { name: "Sábana digital de calificaciones" })).toBeInTheDocument();
    expect(screen.getByText("Alvarado, Diego")).toBeInTheDocument();

    // Exportar Excel
    await user.click(screen.getByRole("button", { name: "Exportar a Excel" }));
    expect(exportSpy).toHaveBeenCalledTimes(1);

    // Pestaña Revisión y pendientes
    await user.click(screen.getByRole("tab", { name: "Revisión y pendientes" }));
    expect(await screen.findByText(/Materias en revisión/, {}, TIMEOUT)).toBeInTheDocument();

    // Registrar 1.ª forma reprobada (08) → habilita 2.ª forma
    await user.click(screen.getByRole("button", { name: "Cargar 1.ª forma" }));
    const revDialog = await screen.findByRole("dialog", { name: "Registrar 1.ª forma de revisión" });
    await user.type(within(revDialog).getByLabelText(/^Calificación de revisión/), "8");
    await user.click(within(revDialog).getByRole("button", { name: "Guardar revisión" }));

    expect(await screen.findByText("1.ª forma: 08", {}, TIMEOUT)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Cargar 2.ª forma" }, TIMEOUT)).toBeInTheDocument();

    // Registrar momento 1 de materia pendiente aprobando (14) → cambia estado a Aprobada
    await user.click(screen.getByRole("button", { name: "Registrar momento 1" }));
    const pendDialog = await screen.findByRole("dialog", { name: /Momento 1/ });
    await user.type(within(pendDialog).getByLabelText(/^Calificación/), "14");
    await user.click(within(pendDialog).getByRole("button", { name: "Registrar momento" }));

    expect(await screen.findByText("M1: 14", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("Aprobada")).toBeInTheDocument();
  });

  test("Primaria: permite confirmar la calificación final anual usando el literal sugerido", async () => {
    serveNotas({}, { puedeEditar: true });
    signIn(ADMIN_NOTAS);
    const user = userEvent.setup();

    renderRoute("/gedure/notas/secciones/20/sabana");

    await screen.findByRole("heading", { level: 1, name: "3.er Grado A" }, TIMEOUT);
    expect(screen.queryByRole("tab", { name: "Revisión y pendientes" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Calificación final" }));

    const botonesSugerido = await screen.findAllByRole("button", { name: /Usar sugerido \(A\)/ }, TIMEOUT);
    await user.click(botonesSugerido[0]);

    const apreciacion = screen.getByRole("textbox", { name: "Apreciación final de Castillo, Mateo" });
    await user.type(apreciacion, "Culminó el grado con desempeño sobresaliente.");

    const saveBar = await screen.findByRole("region", { name: "Cambios pendientes" });
    await user.click(within(saveBar).getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("Final: A", {}, TIMEOUT)).toBeInTheDocument();
  });

  test("trunca nombres largos en la columna fija y permite consultar el nombre completo", async () => {
    const user = userEvent.setup();
    const nombre = "Apellidos muy extensos, Nombres igualmente extensos";

    render(
      <SabanaTable
        sabana={{
          seccion: { escala: "numerica" },
          materias: [],
          estudiantes: [
            {
              inscripcion_id: 1,
              numero_lista: 1,
              estudiante: { apellidos: "Apellidos muy extensos", nombres: "Nombres igualmente extensos" },
              resumen: {},
            },
          ],
        }}
      />,
    );

    const nombreEstudiante = screen.getByText(nombre);
    expect(nombreEstudiante).toHaveStyle({
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    });

    await user.hover(nombreEstudiante);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(nombre);
  });
});
