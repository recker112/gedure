import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetAuth } from "../../../test/authBackend";
import { mockRoutes } from "../../../test/mockFetch";
import { renderRoute } from "../../../test/renderRoute";

const TIMEOUT = { timeout: 8000 };

const CONVOCATORIA_ABIERTA = {
  id: 1,
  titulo: "Preselección 2026-2027",
  descripcion: "Bienvenidos al proceso de **nuevos ingresos**.",
  instrucciones: "- Consignar partida de nacimiento en entrevista.",
  fecha_inicio: "2026-09-01",
  fecha_fin: "2026-12-31",
  acepta_solicitudes: true,
  periodo_escolar: { id: 1, nombre: "2026-2027" },
  grados: [
    {
      grado_id: 10,
      nombre: "1.er Grado",
      nombre_corto: "1G",
      orden: 1,
      plan_estudio_id: 1,
      plan_nombre: "Primaria",
      nivel: "primaria",
      requiere_cedula_aspirante: false,
    },
    {
      grado_id: 20,
      nombre: "1.er Año",
      nombre_corto: "1A",
      orden: 1,
      plan_estudio_id: 2,
      plan_nombre: "Telemática",
      nivel: "media_tecnica",
      requiere_cedula_aspirante: true,
    },
  ],
};

describe("Pantallas públicas de preselección", () => {
  afterEach(() => {
    cleanup();
    resetAuth();
  });

  test("/preseleccion muestra estado cerrado cuando no hay convocatoria abierta", async () => {
    mockRoutes({
      "GET /publico/preseleccion/activa": { body: { status: 200, data: null } },
    });

    renderRoute("/preseleccion");

    expect(
      await screen.findByRole("heading", { name: "Actualmente no hay una convocatoria abierta" }, TIMEOUT),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Consultar mi solicitud/i })[0]).toHaveAttribute(
      "href",
      "/preseleccion/consultar",
    );
    expect(screen.getByRole("link", { name: /Ir a contacto/i })).toHaveAttribute("href", "/contactanos");
  });

  test("/preseleccion valida cédula en Media Técnica, muestra 422 inline y confirma con código", async () => {
    const user = userEvent.setup();
    let intentos = 0;

    const backend = mockRoutes({
      "GET /publico/preseleccion/activa": { body: { status: 200, data: CONVOCATORIA_ABIERTA } },
      "POST /publico/preseleccion/solicitudes": () => {
        intentos += 1;
        if (intentos === 1) {
          return {
            status: 422,
            body: {
              message: "Revisa los datos.",
              errors: {
                representante_email: ["El correo ingresado no es válido."],
              },
            },
          };
        }
        return {
          status: 201,
          body: {
            status: 201,
            msg: "Hemos recibido tu solicitud de preselección.",
            data: { codigo: "PRE-2026-0001" },
          },
        };
      },
    });

    renderRoute("/preseleccion");

    expect(await screen.findByRole("heading", { name: "Preselección 2026-2027" }, TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText(/Consignar partida de nacimiento/)).toBeInTheDocument();
    expect(screen.getByText("nuevos ingresos")).toBeInTheDocument();

    // Seleccionar Media Técnica -> exige cédula del aspirante
    await user.click(screen.getByLabelText(/Grado o año solicitado/));
    await user.click(await screen.findByRole("option", { name: "1.er Año · Telemática" }));
    expect(screen.getByText("Obligatoria para Educación Media Técnica.")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Nombres del aspirante/), "Lucía");
    await user.type(screen.getByLabelText(/Apellidos del aspirante/), "Pérez");

    const fechaGroup = screen.getByRole("group", { name: /^Fecha de nacimiento/ });
    fireEvent.change(fechaGroup.parentElement.querySelector("input"), { target: { value: "12/05/2014" } });

    await user.click(screen.getAllByLabelText(/^Sexo/)[0]);
    await user.click(await screen.findByRole("option", { name: "Femenino" }));

    await user.type(screen.getByLabelText(/Cédula del representante/), "V-12345678");
    await user.type(screen.getByLabelText(/Nombre completo del representante/), "Ana Pérez");
    await user.type(screen.getByLabelText(/Correo electrónico/), "ana@ejemplo.test");
    await user.type(screen.getByLabelText(/Teléfono de contacto/), "0412-1234567");

    await user.click(screen.getByLabelText(/Parentesco con el aspirante/));
    await user.click(await screen.findByRole("option", { name: "Madre" }));

    // Primer envío sin cédula en Media Técnica -> error local
    await user.click(screen.getByRole("button", { name: "Enviar solicitud" }));
    expect(
      await screen.findByText("La cédula del aspirante es obligatoria para Educación Media Técnica."),
    ).toBeInTheDocument();

    // Cambiar a Primaria -> cédula opcional y envío pasa al backend (primer intento 422)
    await user.click(screen.getByLabelText(/Grado o año solicitado/));
    await user.click(await screen.findByRole("option", { name: "1.er Grado · Primaria" }));
    await user.click(screen.getByRole("button", { name: "Enviar solicitud" }));

    expect(await screen.findByText("El correo ingresado no es válido.")).toBeInTheDocument();

    // Segundo envío -> éxito 201 y código visible
    await user.click(screen.getByRole("button", { name: "Enviar solicitud" }));

    expect(await screen.findByText("PRE-2026-0001")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Consultar estado" })).toHaveAttribute(
      "href",
      "/preseleccion/consultar?codigo=PRE-2026-0001",
    );

    const post = backend.calls.find((c) => c.method === "POST" && c.path === "/publico/preseleccion/solicitudes");
    expect(post?.body.grado_id).toBe(10);
    expect(post?.body.aspirante_cedula).toBeNull();
  });

  test("/preseleccion/consultar prellena el código, muestra cita y maneja 404", async () => {
    const user = userEvent.setup();
    let encontrado = true;

    mockRoutes({
      "POST /publico/preseleccion/consultar": () =>
        encontrado
          ? {
              body: {
                status: 200,
                data: {
                  codigo: "PRE-2026-0001",
                  estado: "citado",
                  estado_label: "Citado a entrevista",
                  convocatoria_titulo: "Preselección 2026-2027",
                  periodo_nombre: "2026-2027",
                  grado_nombre: "1.er Grado",
                  plan_nombre: "Primaria",
                  aspirante_nombres: "Lucía",
                  cita_at: "2026-10-15T13:00:00Z",
                  cita_lugar: "Dirección del plantel",
                  cita_notas: "Traer partida de nacimiento.",
                  mensaje_representante: "Favor asistir 10 minutos antes.",
                  created_at: "2026-10-01T14:00:00Z",
                },
              },
            }
          : {
              status: 404,
              body: {
                status: 404,
                msg: "No encontramos una solicitud con ese código y cédula de representante.",
              },
            },
    });

    renderRoute("/preseleccion/consultar?codigo=PRE-2026-0001");

    const codigoInput = await screen.findByLabelText(/Código de seguimiento/, {}, TIMEOUT);
    expect(codigoInput).toHaveValue("PRE-2026-0001");

    await user.type(screen.getByLabelText(/Cédula del representante/), "V-12345678");
    await user.click(screen.getByRole("button", { name: "Consultar estado" }));

    expect(await screen.findByText("Citado a entrevista")).toBeInTheDocument();
    expect(screen.getByText(/Dirección del plantel/)).toBeInTheDocument();
    expect(screen.getByText("Traer partida de nacimiento.")).toBeInTheDocument();
    expect(screen.getByText("Favor asistir 10 minutos antes.")).toBeInTheDocument();

    encontrado = false;
    await user.click(screen.getByRole("button", { name: "Consultar estado" }));
    expect(
      await screen.findByText("No encontramos una solicitud con ese código y cédula de representante."),
    ).toBeInTheDocument();
  });

  test("HomePage muestra la franja CTA de preselección solo cuando acepta_solicitudes es true", async () => {
    const emptyBackend = mockRoutes({
      "GET /publico/noticias": {
        body: {
          status: 200,
          data: [],
          meta: { current_page: 1, last_page: 1, per_page: 3, total: 0, from: null, to: null },
        },
      },
      "GET /publico/preseleccion/activa": { body: { status: 200, data: null } },
    });

    const first = renderRoute("/");
    expect(await screen.findByRole("heading", { level: 1, name: "Enfocados en el Estudio y la Fe" }, TIMEOUT)).toBeInTheDocument();
    await waitFor(() =>
      expect(emptyBackend.calls.some((c) => c.path === "/publico/preseleccion/activa")).toBe(true),
    );
    expect(screen.queryByRole("link", { name: "Postular ahora" })).not.toBeInTheDocument();
    first.unmount();
    resetAuth();

    mockRoutes({
      "GET /publico/noticias": {
        body: {
          status: 200,
          data: [],
          meta: { current_page: 1, last_page: 1, per_page: 3, total: 0, from: null, to: null },
        },
      },
      "GET /publico/preseleccion/activa": { body: { status: 200, data: CONVOCATORIA_ABIERTA } },
    });

    renderRoute("/");
    const ctaLink = await screen.findByRole("link", { name: "Postular ahora" }, TIMEOUT);
    expect(ctaLink).toHaveAttribute("href", "/preseleccion");
    const section = ctaLink.closest("section");
    expect(within(section).getByText("Preselección 2026-2027")).toBeInTheDocument();
    expect(within(section).getByRole("link", { name: "Consultar solicitud" })).toHaveAttribute(
      "href",
      "/preseleccion/consultar",
    );
  });
});
