import { serveAuth } from "../../../test/authBackend";

export const CONFIG_FINANZAS_FIXTURE = {
  moneda_defecto: "USD",
  dia_vencimiento_mensualidad: 5,
  generacion_mensual_activa: false,
  dia_generacion_mensual: 1,
  meses_generacion: null,
  auto_cobrar_mensualidad: true,
  dias_gracia_mora: 5,
  bloquear_boletas_por_mora: true,
  umbral_deudas_vencidas_bloqueo: 1,
  bloquear_alcance: "estudiante",
  mensaje_bloqueo_boleta: null,
  permitir_transferencia_monedero: false,
  actualizada_por: null,
  updated_at: "2026-12-18T12:00:00.000Z",
};

export const TASAS_FIXTURE = [
  {
    id: 2,
    moneda_origen: "USD",
    tasa_x10000: 9474028,
    tasa: "947.4028",
    fecha_valor: "2026-12-21",
    origen: "bcv_auto",
    observacion: "Sincronizada desde DolarVZLA (BCV).",
    registrada_por: null,
  },
  {
    id: 1,
    moneda_origen: "USD",
    tasa_x10000: 9407704,
    tasa: "940.7704",
    fecha_valor: "2026-12-18",
    origen: "manual",
    observacion: "Carga inicial",
    registrada_por: { id: 1, name: "Administrador", username: "11111111" },
  },
];

export const CONCEPTOS_FIXTURE = [
  {
    id: 1,
    nombre: "Mensualidad Primaria",
    tipo: "mensualidad",
    moneda: "USD",
    monto_centavos: 2000,
    monto: "20.00",
    aplica_becados: false,
    nivel: "primaria",
    plan_estudio_id: null,
    plan_estudio: null,
    activo: true,
  },
  {
    id: 2,
    nombre: "Inscripción General",
    tipo: "inscripcion",
    moneda: "USD",
    monto_centavos: 3500,
    monto: "35.00",
    aplica_becados: true,
    nivel: null,
    plan_estudio_id: null,
    plan_estudio: null,
    activo: true,
  },
];

export const PLANES_FIXTURE = [
  { id: 1, nombre: "Educación Primaria", nivel: "primaria", codigo_ministerio: "11000" },
  { id: 2, nombre: "Telemática", nivel: "media_tecnica", codigo_ministerio: "31019" },
];

/**
 * Simula los endpoints de Finanzas + Auth con estado fresco por test.
 */
export function serveFinanzas(overrides = {}) {
  let config = { ...CONFIG_FINANZAS_FIXTURE };
  const tasas = TASAS_FIXTURE.map((t) => ({ ...t }));
  const conceptos = CONCEPTOS_FIXTURE.map((c) => ({ ...c }));
  let nextTasaId = 10;
  let nextConceptoId = 10;

  return serveAuth({
    "GET /finanzas/configuracion": () => ({
      body: { status: 200, data: { ...config } },
    }),

    "PUT /finanzas/configuracion": ({ body }) => {
      config = {
        ...config,
        ...body,
        updated_at: new Date().toISOString(),
      };
      return {
        body: { status: 200, msg: "Configuración financiera actualizada.", data: { ...config } },
      };
    },

    "GET /finanzas/tasas": () => ({
      body: {
        status: 200,
        vigente: tasas[0] ? { ...tasas[0] } : null,
        data: tasas.map((t) => ({ ...t })),
        meta: { current_page: 1, last_page: 1, per_page: 15, total: tasas.length },
      },
    }),

    "POST /finanzas/tasas": ({ body }) => {
      const normalized = Number(String(body.tasa).replace(",", ".")).toFixed(4);
      const nueva = {
        id: nextTasaId++,
        moneda_origen: "USD",
        tasa_x10000: Math.round(Number(normalized) * 10000),
        tasa: normalized,
        fecha_valor: body.fecha_valor,
        origen: "manual",
        observacion: body.observacion ?? null,
        registrada_por: { id: 1, name: "Administrador", username: "11111111" },
      };
      tasas.unshift(nueva);
      return {
        status: 201,
        body: { status: 201, msg: "Tasa de cambio registrada correctamente.", data: nueva },
      };
    },

    "POST /finanzas/tasas/sincronizar": () => {
      const nueva = {
        id: nextTasaId++,
        moneda_origen: "USD",
        tasa_x10000: 9501234,
        tasa: "950.1234",
        fecha_valor: "2026-12-22",
        origen: "bcv_auto",
        observacion: "Sincronizada desde DolarVZLA (BCV).",
        registrada_por: null,
      };
      tasas.unshift(nueva);
      return {
        body: { status: 200, msg: "Tasa del BCV sincronizada correctamente.", data: nueva },
      };
    },

    "GET /finanzas/conceptos": ({ search }) => {
      const q = (search.get("search") ?? "").toLowerCase();
      const tipo = search.get("tipo") ?? "";
      const activo = search.get("activo") ?? "";
      const filtrados = conceptos.filter((c) => {
        if (q && !c.nombre.toLowerCase().includes(q)) return false;
        if (tipo && c.tipo !== tipo) return false;
        if (activo === "true" && !c.activo) return false;
        if (activo === "false" && c.activo) return false;
        return true;
      });
      return { body: { status: 200, data: filtrados } };
    },

    "POST /finanzas/conceptos": ({ body }) => {
      const plan = body.plan_estudio_id ? PLANES_FIXTURE.find((p) => p.id === body.plan_estudio_id) ?? null : null;
      const nuevo = {
        id: nextConceptoId++,
        ...body,
        monto_centavos: Math.round(Number(String(body.monto).replace(",", ".")) * 100),
        monto: Number(String(body.monto).replace(",", ".")).toFixed(2),
        plan_estudio: plan,
        activo: body.activo ?? true,
      };
      conceptos.push(nuevo);
      return {
        status: 201,
        body: { status: 201, msg: "Concepto de cobro creado correctamente.", data: nuevo },
      };
    },

    "PUT /finanzas/conceptos/{id}": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const idx = conceptos.findIndex((c) => c.id === id);
      if (idx === -1) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      const next = { ...conceptos[idx], ...body };
      if (body.monto !== undefined) {
        next.monto = Number(String(body.monto).replace(",", ".")).toFixed(2);
        next.monto_centavos = Math.round(Number(next.monto) * 100);
      }
      conceptos[idx] = next;
      return {
        body: { status: 200, msg: "Concepto de cobro actualizado correctamente.", data: next },
      };
    },

    "GET /academico/planes-estudio": () => ({
      body: { status: 200, data: PLANES_FIXTURE },
    }),

    ...overrides,
  });
}
