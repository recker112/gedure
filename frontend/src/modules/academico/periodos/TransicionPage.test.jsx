import { afterEach, describe, expect, test, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, signIn } from "../../../test/authBackend";
import { PERIODOS_FIXTURE, serveAcademico } from "../test/academicoBackend";

const TIMEOUT = { timeout: 8000 };

const ADMIN_TRANSICION = {
  permissions: {
    "academico.periodo.show": true,
    "academico.periodo.update": true,
    "academico.seccion.show": true,
    "academico.seccion.create": true,
  },
  roles: ["admin"],
};

function createPreviewData({ conSeccionesDestino = true } = {}) {
  const seccionesDestino = conSeccionesDestino
    ? [
        {
          id: 701,
          grado_id: 201,
          letra: "A",
          codigo: "1A-TEL",
          grado: { id: 201, orden: 1, nombre: "1.er Año", nombre_corto: "1A" },
          plan: { id: 2, nombre: "Telemática", nivel: "media_tecnica" },
        },
        {
          id: 702,
          grado_id: 202,
          letra: "A",
          codigo: "2A-TEL",
          grado: { id: 202, orden: 2, nombre: "2.º Año", nombre_corto: "2A" },
          plan: { id: 2, nombre: "Telemática", nivel: "media_tecnica" },
        },
      ]
    : [];

  return {
    periodo_origen: { id: 2, nombre: "2026-2027", estado: "activo" },
    periodo_destino: { id: 3, nombre: "2027-2028", estado: "borrador" },
    resumen: {
      total_activas: 3,
      a_promover: 1,
      a_elegir_plan: 1,
      a_egresar: 1,
    },
    secciones_destino: seccionesDestino,
    secciones_origen: [
      {
        seccion_id: 501,
        letra: "A",
        codigo: "6G-A",
        grado: { id: 106, orden: 6, nombre: "6.º Grado", nombre_corto: "6G", es_egreso: false },
        plan: { id: 1, nombre: "Educación Primaria", nivel: "primaria" },
        grado_destino_sugerido: null,
        accion_sugerida: "elegir_plan",
        permite_materias_pendientes: false,
        pensum_origen: [],
        inscripciones: [
          {
            inscripcion_id: 1001,
            numero_lista: 1,
            estudiante: { id: 1, cedula: "31000001", nombres: "Mateo", apellidos: "Díaz" },
            accion_sugerida: "elegir_plan",
            seccion_destino_sugerida_id: null,
            seccion_repitiente_sugerida_id: null,
            ya_inscrito_destino: false,
          },
        ],
      },
      {
        seccion_id: 502,
        letra: "A",
        codigo: "1A-TEL",
        grado: { id: 201, orden: 1, nombre: "1.er Año", nombre_corto: "1A", es_egreso: false },
        plan: { id: 2, nombre: "Telemática", nivel: "media_tecnica" },
        grado_destino_sugerido: { id: 202, nombre: "2.º Año", nombre_corto: "2A" },
        accion_sugerida: "promovida",
        permite_materias_pendientes: true,
        pensum_origen: [
          { id: 1, codigo: "MAT", nombre: "Matemática", nombre_corto: "Mat." },
          { id: 2, codigo: "PROG1", nombre: "Programación I", nombre_corto: "Prog. I" },
          { id: 3, codigo: "FIS", nombre: "Física", nombre_corto: "Fís." },
        ],
        inscripciones: [
          {
            inscripcion_id: 1002,
            numero_lista: 1,
            estudiante: { id: 2, cedula: "31000002", nombres: "Lucía", apellidos: "Pérez" },
            accion_sugerida: "promovida",
            seccion_destino_sugerida_id: conSeccionesDestino ? 702 : null,
            seccion_repitiente_sugerida_id: conSeccionesDestino ? 701 : null,
            ya_inscrito_destino: false,
          },
        ],
      },
      {
        seccion_id: 503,
        letra: "A",
        codigo: "6A-TEL",
        grado: { id: 206, orden: 6, nombre: "6.º Año", nombre_corto: "6A", es_egreso: true },
        plan: { id: 2, nombre: "Telemática", nivel: "media_tecnica" },
        grado_destino_sugerido: null,
        accion_sugerida: "egresada",
        permite_materias_pendientes: true,
        pensum_origen: [],
        inscripciones: [
          {
            inscripcion_id: 1003,
            numero_lista: 1,
            estudiante: { id: 3, cedula: "31000003", nombres: "Diego", apellidos: "Rivas" },
            accion_sugerida: "egresada",
            seccion_destino_sugerida_id: null,
            seccion_repitiente_sugerida_id: null,
            ya_inscrito_destino: false,
          },
        ],
      },
    ],
  };
}

describe("TransicionPage (/gedure/academico/periodos/:id/transicion)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin academico.periodo.update redirige a /gedure/no-perm", async () => {
    serveAcademico();
    signIn({ permissions: { "academico.periodo.show": true } });
    const { router } = renderRoute("/gedure/academico/periodos/2/transicion");

    await screen.findByRole("heading", { level: 1, name: "No tienes permiso para ver esta página" }, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("ofrece copiar secciones cuando el periodo destino está vacío y recarga sugerencias", async () => {
    let copied = false;
    serveAcademico({
      "GET /academico/periodos/{id}/transicion": () => ({
        body: { status: 200, data: createPreviewData({ conSeccionesDestino: copied }) },
      }),
      "POST /academico/periodos/{id}/copiar-secciones": () => {
        copied = true;
        return {
          body: {
            status: 200,
            msg: "Se copiaron 2 secciones",
            data: { created: 2, skipped: 0, asignaciones_copiadas: 1 },
          },
        };
      },
    });
    signIn(ADMIN_TRANSICION);
    const user = userEvent.setup();

    renderRoute("/gedure/academico/periodos/2/transicion");

    await screen.findByText(/Debes cerrar los 3 lapsos de 2026-2027 antes de ejecutar la transición/, {}, TIMEOUT);
    const emptySeccionesText = await screen.findByText(/aún no tiene secciones creadas/, {}, TIMEOUT);
    const alert = emptySeccionesText.closest("[role='alert']");
    await user.click(within(alert).getByRole("button", { name: "Copiar secciones" }));

    const dialog = await screen.findByRole("dialog", { name: /Copiar secciones hacia 2027-2028/ });
    await user.click(within(dialog).getByRole("button", { name: "Copiar secciones" }));

    expect(await screen.findByRole("button", { name: "Ejecutar transición" }, TIMEOUT)).toBeDisabled();
    expect(screen.queryByText(/aún no tiene secciones creadas/)).not.toBeInTheDocument();
  });

  test("permite elegir mención para 6.º grado, marcar >2 pendientes con aviso y ejecutar transición", async () => {
    const ejecutarSpy = vi.fn(({ body }) => ({
      body: {
        status: 200,
        msg: "Transición completada: 3 inscripciones procesadas",
        data: {
          processed: body.decisiones.map((d) => ({ inscripcion_id: d.inscripcion_id, resultado: d.resultado })),
          skipped: [],
          failed: [],
          advertencias: ["Pérez, Lucía supera el tope orientativo de 2 materias pendientes (3 registradas)"],
        },
      },
    }));

    const periodosLapsosCerrados = PERIODOS_FIXTURE.map((p) =>
      p.id === 2
        ? { ...p, lapsos: p.lapsos.map((l) => ({ ...l, estado: "cerrado", carga_abierta: false })) }
        : p,
    );

    serveAcademico({
      "GET /academico/periodos": () => ({ body: { status: 200, data: periodosLapsosCerrados } }),
      "GET /academico/periodos/{id}/transicion": () => ({
        body: { status: 200, data: createPreviewData({ conSeccionesDestino: true }) },
      }),
      "POST /academico/periodos/{id}/transicion": ejecutarSpy,
    });
    signIn(ADMIN_TRANSICION);
    const user = userEvent.setup();

    renderRoute("/gedure/academico/periodos/2/transicion");

    await screen.findByText("Díaz, Mateo", {}, TIMEOUT);
    const ejecutarBtn = screen.getByRole("button", { name: "Ejecutar transición" });
    expect(ejecutarBtn).toBeDisabled();

    // Elegir mención Telemática 1.er Año A para el egresado de 6.º grado
    const destinoMateo = screen.getByLabelText("Sección destino para Díaz, Mateo");
    await user.click(destinoMateo);
    await user.click(await screen.findByRole("option", { name: "1.er Año A · Telemática" }));

    expect(ejecutarBtn).toBeEnabled();

    // Seleccionar 3 materias pendientes para Lucía Pérez (Media Técnica)
    const pendientesInput = within(screen.getByLabelText("Materias pendientes para Pérez, Lucía")).getByRole("combobox");
    await user.click(pendientesInput);
    await user.click(await screen.findByRole("option", { name: "Mat." }));
    await user.click(await screen.findByRole("option", { name: "Prog. I" }));
    await user.click(await screen.findByRole("option", { name: "Fís." }));

    expect(await screen.findByText(/3 pendientes \(supera el tope orientativo de 2\)/)).toBeInTheDocument();

    // Ejecutar transición y confirmar
    await user.click(ejecutarBtn);
    const confirm = await screen.findByRole("dialog", { name: /Ejecutar transición 2026-2027 → 2027-2028/ });
    await user.click(within(confirm).getByRole("button", { name: "Confirmar transición" }));

    await screen.findByText("Transición hacia 2027-2028 completada", {}, TIMEOUT);
    expect(screen.getByText("Advertencias de materias pendientes")).toBeInTheDocument();
    expect(screen.getAllByText(/supera el tope orientativo de 2 materias pendientes/).length).toBeGreaterThanOrEqual(1);
    expect(ejecutarSpy).toHaveBeenCalledTimes(1);

    const sent = ejecutarSpy.mock.calls[0][0].body;
    expect(sent.periodo_destino_id).toBe(3);
    expect(sent.decisiones).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ inscripcion_id: 1001, resultado: "promovida", seccion_destino_id: 701 }),
        expect.objectContaining({
          inscripcion_id: 1002,
          resultado: "promovida",
          seccion_destino_id: 702,
          materias_pendientes: [1, 2, 3],
        }),
        expect.objectContaining({ inscripcion_id: 1003, resultado: "egresada" }),
      ]),
    );
  });
});
