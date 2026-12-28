import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resolveNotificationMeta } from "../../notifications/registry";
import { tagsForNotification } from "../../realtime/realtimeHandlers";
import { resetAuth, serveAuth, signIn } from "../../test/authBackend";
import { renderRoute } from "../../test/renderRoute";

const TIMEOUT = { timeout: 8000 };

const CONVOCATORIA_ITEM = {
  id: 1,
  titulo: "Preselección 2026-2027",
  descripcion: "Descripción de prueba",
  instrucciones: "- Partida de nacimiento",
  estado: "borrador",
  estado_label: "Borrador",
  fecha_inicio: "2026-09-01",
  fecha_fin: "2026-10-31",
  acepta_solicitudes: false,
  periodo_escolar: { id: 1, nombre: "2026-2027", estado: "activo" },
  total_solicitudes: 0,
  grados_activos_count: 1,
  pendientes_count: 0,
  aceptadas_count: 0,
  cupos: [
    {
      grado_id: 10,
      grado_nombre: "1.er Grado",
      grado_corto: "1G",
      plan_estudio_id: 1,
      plan_nombre: "Primaria",
      cupos: 20,
      activo: true,
      aceptadas_count: 0,
    },
  ],
};

const SOLICITUD_DETALLE = {
  id: 10,
  codigo: "PRE-2026-0010",
  convocatoria_id: 1,
  grado_id: 10,
  estado: "pendiente",
  estado_label: "Pendiente",
  es_terminal: false,
  aspirante_nacionalidad: "V",
  aspirante_cedula: null,
  aspirante_nombres: "Lucía",
  aspirante_apellidos: "Pérez",
  aspirante_nombre_completo: "Lucía Pérez",
  aspirante_fecha_nacimiento: "2019-05-12",
  aspirante_sexo: "F",
  aspirante_sexo_label: "Femenino",
  aspirante_estado_nacimiento: "Aragua",
  aspirante_lugar_nacimiento: "Turmero",
  aspirante_direccion: "Calle Bolívar 12",
  plantel_procedencia: "U.E. Demo",
  representante_cedula: "12345678",
  representante_nombre: "Ana Pérez",
  representante_email: "ana@ejemplo.test",
  representante_telefono: "0412-1234567",
  parentesco: "madre",
  parentesco_label: "Madre",
  cita_at: null,
  cita_lugar: null,
  cita_notas: null,
  mensaje_representante: null,
  observaciones_internas: null,
  convocatoria: {
    id: 1,
    titulo: "Preselección 2026-2027",
    periodo_escolar_id: 1,
    periodo_escolar: { id: 1, nombre: "2026-2027", estado: "activo" },
  },
  grado: {
    id: 10,
    nombre: "1.er Grado",
    plan_estudio: { id: 1, nombre: "Primaria", nivel: "primaria" },
  },
  coincidencias: {
    representante_existente: {
      id: 99,
      name: "Ana Pérez",
      username: "12345678",
      email: "ana@ejemplo.test",
      estado: "activo",
      tiene_rol_representante: true,
      trashed: false,
      suspended: false,
    },
    correo_en_otra_cuenta: null,
    estudiante_existente: null,
  },
  secciones_disponibles: [
    { id: 5, letra: "A", codigo: "1G-A", capacidad: 30, inscripciones_activas_count: 10 },
  ],
  cupo_info: { cupos: 20, activo: true, aceptadas: 5, disponible: 15 },
  created_at: "2026-09-10T14:00:00Z",
};

describe("Módulo administrativo de Preselección", () => {
  afterEach(() => {
    cleanup();
    resetAuth();
    vi.restoreAllMocks();
  });

  test("registra icono de notificación y tags realtime para preseleccion_recibida", () => {
    const meta = resolveNotificationMeta("preseleccion_recibida");
    expect(meta.color).toBe("info");
    expect(meta.icon).toBeTruthy();

    const tags = tagsForNotification({ type: "preseleccion_recibida" });
    expect(tags).toContain("SolicitudPreseleccion");
    expect(tags).toContain("ConvocatoriaPreseleccion");
  });

  test("ConvocatoriasPage lista, crea convocatoria con cupos y abre vía ConfirmDialog", async () => {
    const user = userEvent.setup();
    const backend = serveAuth({
      "GET /preseleccion/convocatorias": {
        body: {
          status: 200,
          data: [CONVOCATORIA_ITEM],
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
        },
      },
      "GET /academico/periodos": {
        body: { status: 200, data: [{ id: 1, nombre: "2026-2027", estado: "activo" }] },
      },
      "GET /academico/planes-estudio": {
        body: {
          status: 200,
          data: [{ id: 1, nombre: "Primaria", grados: [{ id: 10, nombre: "1.er Grado" }] }],
        },
      },
      "POST /preseleccion/convocatorias": {
        status: 201,
        body: { status: 201, msg: "Convocatoria creada en borrador.", data: CONVOCATORIA_ITEM },
      },
      "POST /preseleccion/convocatorias/1/abrir": {
        body: { status: 200, msg: "Convocatoria abierta.", data: { ...CONVOCATORIA_ITEM, estado: "abierta" } },
      },
    });

    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure/preseleccion/convocatorias");

    expect(await screen.findByText("Preselección 2026-2027", {}, TIMEOUT)).toBeInTheDocument();

    // Abrir diálogo de crear convocatoria
    await user.click(screen.getByRole("button", { name: "Nueva convocatoria" }));
    const tituloInput = await screen.findByLabelText(/Título de la convocatoria/);
    await user.type(tituloInput, "Preselección Nueva");
    await user.click(screen.getByRole("switch", { name: "Habilitar 1.er Grado de Primaria" }));
    await user.click(screen.getByRole("button", { name: "Guardar convocatoria" }));

    await waitFor(() => {
      const post = backend.calls.find((c) => c.method === "POST" && c.path === "/preseleccion/convocatorias");
      expect(post?.body.titulo).toBe("Preselección Nueva");
      expect(post?.body.cupos).toEqual([{ grado_id: 10, activo: true, cupos: null }]);
    });

    // Abrir convocatoria existente (esperar a que termine la transición de cierre del panel)
    await user.click(await screen.findByRole("button", { name: "Abrir Preselección 2026-2027" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Abrir convocatoria" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "POST" && c.path === "/preseleccion/convocatorias/1/abrir")).toBe(true);
    });
  });

  test("SolicitudesPage abre detalle desde URL, muestra coincidencias, cita, rechaza, acepta y exporta", async () => {
    const user = userEvent.setup();
    const createObjectUrlSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:fake-url");
    const revokeObjectUrlSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    const backend = serveAuth({
      "GET /preseleccion/solicitudes": {
        body: {
          status: 200,
          data: [SOLICITUD_DETALLE],
          meta: { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1 },
          resumen_estados: {
            pendiente: 1,
            en_revision: 0,
            citado: 0,
            lista_espera: 0,
            aceptada: 0,
            rechazada: 0,
            cancelada: 0,
          },
        },
      },
      "GET /preseleccion/convocatorias": {
        body: {
          status: 200,
          data: [CONVOCATORIA_ITEM],
          meta: { current_page: 1, last_page: 1, per_page: 50, total: 1, from: 1, to: 1 },
        },
      },
      "GET /preseleccion/solicitudes/10": {
        body: { status: 200, data: SOLICITUD_DETALLE },
      },
      "POST /preseleccion/solicitudes/10/estado": {
        body: { status: 200, msg: "Estado actualizado.", data: { ...SOLICITUD_DETALLE, estado: "en_revision" } },
      },
      "POST /preseleccion/solicitudes/10/citar": {
        body: { status: 200, msg: "Cita registrada.", data: { ...SOLICITUD_DETALLE, estado: "citado" } },
      },
      "POST /preseleccion/solicitudes/10/rechazar": {
        body: { status: 200, msg: "Solicitud rechazada.", data: { ...SOLICITUD_DETALLE, estado: "rechazada" } },
      },
      "POST /preseleccion/solicitudes/10/aceptar": {
        body: { status: 200, msg: "Solicitud aceptada.", data: { ...SOLICITUD_DETALLE, estado: "aceptada" } },
      },
      "GET /preseleccion/solicitudes/exportar": {
        body: { ok: true },
      },
    });

    signIn({ is_owner: true, roles: ["owner"] });
    renderRoute("/gedure/preseleccion?solicitud=10");

    expect(await screen.findByText("Pendiente (1)", {}, TIMEOUT)).toBeInTheDocument();
    expect(await screen.findByText(/Ya existe la cuenta activa 12345678/)).toBeInTheDocument();

    // Cambiar estado (el switch de correo inicia desmarcado)
    await user.click(screen.getByRole("button", { name: "Estado" }));
    const notifySwitch = await screen.findByRole("switch", { name: "Notificar por correo electrónico" });
    expect(notifySwitch).not.toBeChecked();
    await user.click(notifySwitch);
    await user.click(screen.getByRole("button", { name: "Actualizar estado" }));

    await waitFor(() => {
      const post = backend.calls.find((c) => c.method === "POST" && c.path === "/preseleccion/solicitudes/10/estado");
      expect(post?.body.enviar_correo).toBe(true);
    });

    // Citar (esperar a que termine la transición de cierre del diálogo)
    await user.click(await screen.findByRole("button", { name: "Citar" }));
    await user.type(await screen.findByLabelText(/Lugar de la entrevista/), "Dirección del plantel");
    await user.click(screen.getByRole("button", { name: "Guardar cita" }));

    await waitFor(() => {
      const post = backend.calls.find((c) => c.method === "POST" && c.path === "/preseleccion/solicitudes/10/citar");
      expect(post?.body.cita_lugar).toBe("Dirección del plantel");
    });

    // Rechazar (esperar a que termine la transición de cierre del diálogo)
    await user.click(await screen.findByRole("button", { name: "Rechazar" }));
    await user.type(await screen.findByLabelText(/Motivo o mensaje para el representante/), "Sin recaudos.");
    await user.click(screen.getByRole("button", { name: "Rechazar solicitud" }));

    await waitFor(() => {
      const post = backend.calls.find((c) => c.method === "POST" && c.path === "/preseleccion/solicitudes/10/rechazar");
      expect(post?.body.mensaje_representante).toBe("Sin recaudos.");
    });

    // Aceptar completando cédula y seleccionando sección
    await user.click(await screen.findByRole("button", { name: "Aceptar solicitud" }));
    await user.type(await screen.findByLabelText(/Cédula o cédula escolar del aspirante/), "32111222");
    await user.click(screen.getByLabelText(/Inscribir en sección/));
    await user.click(await screen.findByRole("option", { name: /Sección A/ }));
    await user.click(screen.getByRole("button", { name: "Confirmar aceptación" }));

    await waitFor(() => {
      const post = backend.calls.find((c) => c.method === "POST" && c.path === "/preseleccion/solicitudes/10/aceptar");
      expect(post?.body.aspirante_cedula).toBe("32111222");
      expect(post?.body.seccion_id).toBe(5);
    });

    // Cerrar panel y exportar
    await user.click(await screen.findByRole("button", { name: "Cerrar expediente" }));
    await user.click(await screen.findByRole("button", { name: "Exportar a Excel" }));

    await waitFor(() => {
      expect(backend.calls.some((c) => c.method === "GET" && c.path === "/preseleccion/solicitudes/exportar")).toBe(true);
    });

    expect(createObjectUrlSpy).toHaveBeenCalled();
    expect(revokeObjectUrlSpy).toHaveBeenCalled();
  });
});
