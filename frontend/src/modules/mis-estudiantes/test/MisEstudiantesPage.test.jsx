import { afterEach, describe, expect, test } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderRoute } from "../../../test/renderRoute";
import { resetAuth, serveAuth, signIn } from "../../../test/authBackend";

const TIMEOUT = { timeout: 8000 };

const MIS_ESTUDIANTES_FIXTURE = [
  {
    id: 10,
    cedula: "31234567",
    nacionalidad: "V",
    nombres: "Sofía",
    apellidos: "Ramírez",
    fecha_nacimiento: "2014-05-10",
    edad: 12,
    sexo: "F",
    estado_nacimiento: "Aragua",
    lugar_nacimiento: "Turmero",
    lateralidad: "derecho",
    direccion: "Urb. La Montaña, Calle 3, Casa 12",
    sector: "urbanizacion",
    tipo_vivienda: "casa",
    zona: "urbana",
    condicion_vivienda: "propia_pagada",
    becado: false,
    alojado: false,
    estado: "activo",
    parentesco: "madre",
    principal: true,
    representantes: [
      { name: "Elena Ramírez", parentesco: "madre", principal: true },
      { name: "Carlos Ramírez", parentesco: "padre", principal: false },
    ],
  },
];

function serveMisEstudiantes(overrides = {}) {
  return serveAuth({
    "GET /mis-estudiantes": { body: { status: 200, data: MIS_ESTUDIANTES_FIXTURE } },
    "GET /mis-estudiantes/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[2], 10);
      const found = MIS_ESTUDIANTES_FIXTURE.find((item) => item.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "El estudiante no existe" } };
      return { body: { status: 200, data: found } };
    },
    "GET /mis-estudiantes/{id}/notas": {
      body: {
        status: 200,
        data: {
          periodos: [{ id: 1, nombre: "2026-2027", estado: "activo" }],
          inscripcion: {
            id: 1001,
            periodo_escolar_id: 1,
            periodo_nombre: "2026-2027",
            grado: "1.er Año",
            letra: "A",
            plan: "Telemática",
            nivel: "media_tecnica",
            escala: "numerica",
            estado: "activa",
          },
          materias: [
            {
              id: 50,
              codigo: "MAT1",
              nombre: "Matemática",
              nombre_corto: "Mat",
              es_pasantia: false,
              lapsos: { 1: 16, 2: 18, 3: 17 },
              promedio_final: 17,
              revision_1: null,
              revision_2: null,
              definitiva: 17,
              aprobada: true,
            },
          ],
          materias_pendientes: [],
          final_primaria: null,
        },
      },
    },
    ...overrides,
  });
}

describe("Módulo mis-estudiantes (vista del representante)", () => {
  afterEach(() => {
    resetAuth();
  });

  test("sin permiso redirige a /gedure/no-perm", async () => {
    serveMisEstudiantes();
    signIn({ permissions: {}, roles: ["profesor"], user: { id: 3, name: "Profe", tiene_estudiantes: false } });
    const { router } = renderRoute("/gedure/mis-estudiantes");

    await screen.findByText(/No tienes permiso/i, {}, TIMEOUT);
    expect(router.state.location.pathname).toBe("/gedure/no-perm");
  });

  test("muestra la lista de estudiantes propios y abre la ficha de solo lectura", async () => {
    serveMisEstudiantes();
    signIn({
      permissions: { "mis-estudiantes.estudiante.show": true },
      roles: ["representante"],
      user: { id: 5, name: "Elena Ramírez", tiene_estudiantes: true },
    });
    const user = userEvent.setup();
    const { router } = renderRoute("/gedure/mis-estudiantes");

    expect(await screen.findByText("Sofía Ramírez", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("V-31234567")).toBeInTheDocument();
    expect(screen.getByText("Madre")).toBeInTheDocument();
    expect(screen.getByText("Principal")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /Sofía Ramírez/ }));

    expect(await screen.findByRole("heading", { level: 1, name: "Sofía Ramírez" }, TIMEOUT)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/gedure/mis-estudiantes/10");
    expect(screen.getByText("Urb. La Montaña, Calle 3, Casa 12")).toBeInTheDocument();
    expect(screen.getByText("Carlos Ramírez")).toBeInTheDocument();
    expect(screen.getByText("Padre")).toBeInTheDocument();

    // Pestaña Calificaciones del representante
    await user.click(screen.getByRole("tab", { name: "Calificaciones" }));
    expect(await screen.findByText("Matemática", {}, TIMEOUT)).toBeInTheDocument();
    expect(screen.getAllByText("17").length).toBeGreaterThanOrEqual(2);
  });

  test("un estudiante ajeno o inexistente muestra estado 404", async () => {
    serveMisEstudiantes();
    signIn({
      permissions: { "mis-estudiantes.estudiante.show": true },
      roles: ["representante"],
      user: { id: 5, name: "Elena Ramírez", tiene_estudiantes: true },
    });
    renderRoute("/gedure/mis-estudiantes/999");

    expect(await screen.findByText("No se encontró este estudiante", {}, TIMEOUT)).toBeInTheDocument();
  });

  test("estado vacío cuando no hay estudiantes vinculados", async () => {
    serveMisEstudiantes({ "GET /mis-estudiantes": { body: { status: 200, data: [] } } });
    signIn({
      permissions: { "mis-estudiantes.estudiante.show": true },
      roles: ["admin"],
      user: { id: 2, name: "Admin", tiene_estudiantes: false },
    });
    renderRoute("/gedure/mis-estudiantes");

    expect(await screen.findByText("Aún no tienes estudiantes vinculados", {}, TIMEOUT)).toBeInTheDocument();
  });

  test("en el inicio del panel oculta Mis estudiantes si user.tiene_estudiantes es false y lo muestra si es true", async () => {
    serveMisEstudiantes();
    signIn({
      permissions: { "usuarios.usuario.show": true, "mis-estudiantes.estudiante.show": true },
      roles: ["admin"],
      user: { id: 2, name: "Admin Sin Hijos", tiene_estudiantes: false },
    });
    const first = renderRoute("/gedure");

    await screen.findByRole("heading", { name: /Hola, Admin/i }, TIMEOUT);
    expect(screen.queryByRole("link", { name: /Mis estudiantes/i })).not.toBeInTheDocument();
    first.unmount();
    resetAuth();

    serveMisEstudiantes();
    signIn({
      permissions: { "mis-estudiantes.estudiante.show": true },
      roles: ["representante"],
      user: { id: 5, name: "Elena Ramírez", tiene_estudiantes: true },
    });
    renderRoute("/gedure");

    await screen.findByRole("heading", { name: /Hola, Elena/i }, TIMEOUT);
    expect(screen.getAllByRole("link", { name: /Mis estudiantes/i }).length).toBeGreaterThanOrEqual(1);
  });
});
