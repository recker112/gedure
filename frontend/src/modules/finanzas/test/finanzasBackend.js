import { serveAuth } from "../../../test/authBackend";
import { buildMonederoMorosidadRoutes } from "./monederoMorosidadRoutes";
import { buildPagosRoutes } from "./pagosRoutes";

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
  auto_aplicar_pagos_verificados: false,
  conciliacion_ventana_dias: 1,
  conciliacion_digitos_referencia: 6,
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
  {
    id: 1,
    nombre: "Educación Primaria",
    nivel: "primaria",
    codigo_ministerio: "11000",
    grados: [
      { id: 11, nombre: "1er grado", nombre_corto: "1.º" },
      { id: 12, nombre: "2do grado", nombre_corto: "2.º" },
    ],
  },
  {
    id: 2,
    nombre: "Telemática",
    nivel: "media_tecnica",
    codigo_ministerio: "31019",
    grados: [
      { id: 21, nombre: "1er año", nombre_corto: "1.º año" },
    ],
  },
];

export const PERIODOS_FIXTURE = [
  { id: 1, nombre: "2026-2027", estado: "activo" },
  { id: 2, nombre: "2025-2026", estado: "cerrado" },
];

export const SECCIONES_FIXTURE = [
  { id: 101, letra: "A", periodo_escolar_id: 1, grado: { id: 11, nombre: "1er grado" } },
];

export const ESTUDIANTES_FIXTURE = [
  {
    id: 50,
    nacionalidad: "V",
    cedula: "30123456",
    nombres: "Sofía",
    apellidos: "Pérez",
    becado: false,
  },
];

export const RESUMEN_FIXTURE = {
  por_cobrar_usd_centavos: 4500,
  por_cobrar_usd: "45.00",
  por_cobrar_ves_centavos: 0,
  por_cobrar_ves: "0.00",
  vencido_usd_centavos: 2000,
  vencido_usd: "20.00",
  vencido_ves_centavos: 0,
  vencido_ves: "0.00",
  recaudado_mes_usd_centavos: 8000,
  recaudado_mes_usd: "80.00",
  recaudado_mes_ves_centavos: 0,
  recaudado_mes_ves: "0.00",
  deudas_vencidas_count: 1,
  estudiantes_morosos_count: 1,
  dias_gracia_mora: 5,
  tasa_vigente: {
    tasa_x10000: 9474028,
    tasa: "947.4028",
    fecha_valor: "2026-12-21",
  },
};

export const DEUDAS_FIXTURE = [
  {
    id: 1,
    lote_id: null,
    concepto_id: 1,
    periodo_escolar_id: 1,
    estudiante_id: 50,
    representante_id: 70,
    tipo: "mensualidad",
    descripcion: "Mensualidad Octubre 2026",
    mes_correspondiente: "2026-10",
    moneda: "USD",
    monto_original_centavos: 2000,
    monto_original: "20.00",
    descuento_centavos: 0,
    descuento: "0.00",
    monto_centavos: 2000,
    monto: "20.00",
    pagado_centavos: 0,
    pagado: "0.00",
    saldo_pendiente_centavos: 2000,
    saldo_pendiente: "20.00",
    equivalente_ves_centavos: 1894806,
    equivalente_ves: "18948.06",
    estado: "pendiente",
    vencida: true,
    fecha_emision: "2026-10-01",
    fecha_vencimiento: "2026-10-05",
    pagada_at: null,
    motivo_ajuste: null,
    anulada_at: null,
    estudiante: { id: 50, cedula: "V-30123456", nombre: "Sofía Pérez", becado: false },
    representante: { id: 70, name: "Ana Pérez", username: "15000111", email: "ana@example.test" },
    periodo: { id: 1, nombre: "2026-2027" },
    concepto: { id: 1, nombre: "Mensualidad Primaria", tipo: "mensualidad" },
    abonos: [],
    monedero_saldo_centavos: 2500,
    monedero_saldo: "25.00",
    created_at: "2026-10-01T10:00:00.000Z",
  },
  {
    id: 2,
    lote_id: null,
    concepto_id: 2,
    periodo_escolar_id: 1,
    estudiante_id: 50,
    representante_id: 70,
    tipo: "inscripcion",
    descripcion: "Inscripción 2026-2027",
    mes_correspondiente: null,
    moneda: "USD",
    monto_original_centavos: 2500,
    monto_original: "25.00",
    descuento_centavos: 0,
    descuento: "0.00",
    monto_centavos: 2500,
    monto: "25.00",
    pagado_centavos: 0,
    pagado: "0.00",
    saldo_pendiente_centavos: 2500,
    saldo_pendiente: "25.00",
    equivalente_ves_centavos: 2368507,
    equivalente_ves: "23685.07",
    estado: "pendiente",
    vencida: false,
    fecha_emision: "2026-12-01",
    fecha_vencimiento: "2026-12-30",
    pagada_at: null,
    motivo_ajuste: null,
    anulada_at: null,
    estudiante: { id: 50, cedula: "V-30123456", nombre: "Sofía Pérez", becado: false },
    representante: { id: 70, name: "Ana Pérez", username: "15000111", email: "ana@example.test" },
    periodo: { id: 1, nombre: "2026-2027" },
    concepto: { id: 2, nombre: "Inscripción General", tipo: "inscripcion" },
    abonos: [],
    monedero_saldo_centavos: 2500,
    monedero_saldo: "25.00",
    created_at: "2026-12-01T10:00:00.000Z",
  },
];

export const LOTES_FIXTURE = [
  {
    id: 1,
    periodo_escolar_id: 1,
    concepto_id: 1,
    origen: "automatico",
    tipo: "mensualidad",
    descripcion: "Mensualidad Noviembre 2026",
    mes_correspondiente: "2026-11",
    moneda: "USD",
    monto_centavos: 2000,
    monto: "20.00",
    fecha_emision: "2026-11-01",
    fecha_vencimiento: "2026-11-05",
    alcance: { tipo: "periodo", omitir_becados: true, auto_cobrar_monedero: true },
    estado: "completado",
    total_objetivo: 10,
    creadas: 8,
    omitidas: 1,
    fallidas: 1,
    deudas_pagadas_count: 5,
    deudas_abiertas_count: 3,
    deudas_exoneradas_count: 0,
    detalle_incidencias: [
      { estudiante_id: 88, estudiante: "Carlos Mora", motivo: "Sin representante principal asignado." },
    ],
    error: null,
    periodo: { id: 1, nombre: "2026-2027" },
    concepto: { id: 1, nombre: "Mensualidad Primaria" },
    solicitado_por: null,
    completado_at: "2026-11-01T10:05:00.000Z",
    created_at: "2026-11-01T10:00:00.000Z",
  },
];

const toCents = (val) => Math.round(Number(String(val).replace(",", ".")) * 100);
const fromCents = (cents) => (cents / 100).toFixed(2);

/**
 * Simula los endpoints de Finanzas + Auth + catálogos con estado fresco por test.
 */
export function serveFinanzas(overrides = {}) {
  let config = { ...CONFIG_FINANZAS_FIXTURE };
  const tasas = TASAS_FIXTURE.map((t) => ({ ...t }));
  const conceptos = CONCEPTOS_FIXTURE.map((c) => ({ ...c }));
  const deudas = DEUDAS_FIXTURE.map((d) => ({ ...d, abonos: [...d.abonos] }));
  const lotes = LOTES_FIXTURE.map((l) => ({ ...l, detalle_incidencias: [...(l.detalle_incidencias ?? [])] }));
  let nextTasaId = 10;
  let nextConceptoId = 10;
  let nextDeudaId = 100;
  let nextAbonoId = 500;
  let nextLoteId = 50;

  return serveAuth({
    "GET /finanzas/configuracion": () => ({
      body: { status: 200, data: { ...config } },
    }),

    "PUT /finanzas/configuracion": ({ body }) => {
      config = { ...config, ...body, updated_at: new Date().toISOString() };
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
      return { status: 201, body: { status: 201, msg: "Tasa de cambio registrada correctamente.", data: nueva } };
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
      return { body: { status: 200, msg: "Tasa del BCV sincronizada correctamente.", data: nueva } };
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
        monto_centavos: toCents(body.monto),
        monto: fromCents(toCents(body.monto)),
        plan_estudio: plan,
        activo: body.activo ?? true,
      };
      conceptos.push(nuevo);
      return { status: 201, body: { status: 201, msg: "Concepto de cobro creado correctamente.", data: nuevo } };
    },

    "PUT /finanzas/conceptos/{id}": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const idx = conceptos.findIndex((c) => c.id === id);
      if (idx === -1) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      const next = { ...conceptos[idx], ...body };
      if (body.monto !== undefined) {
        next.monto_centavos = toCents(body.monto);
        next.monto = fromCents(next.monto_centavos);
      }
      conceptos[idx] = next;
      return { body: { status: 200, msg: "Concepto de cobro actualizado correctamente.", data: next } };
    },

    "GET /finanzas/resumen": () => ({ body: { status: 200, data: { ...RESUMEN_FIXTURE } } }),

    "GET /finanzas/deudas": ({ search }) => {
      const q = (search.get("search") ?? "").toLowerCase();
      const estado = search.get("estado") ?? "";
      const tipo = search.get("tipo") ?? "";
      const loteId = search.get("lote_id") ? Number(search.get("lote_id")) : null;
      const vencidas = search.get("vencidas") === "true";
      const filtradas = deudas
        .filter((d) => {
          if (q && !`${d.descripcion} ${d.estudiante?.nombre ?? ""} ${d.representante?.name ?? ""}`.toLowerCase().includes(q)) {
            return false;
          }
          if (estado === "abiertas" && !["pendiente", "parcial"].includes(d.estado)) return false;
          if (estado && estado !== "abiertas" && d.estado !== estado) return false;
          if (tipo && d.tipo !== tipo) return false;
          if (loteId && d.lote_id !== loteId) return false;
          if (vencidas && !d.vencida) return false;
          return true;
        })
        .sort((a, b) =>
          estado === "abiertas" || vencidas
            ? a.fecha_vencimiento.localeCompare(b.fecha_vencimiento)
            : b.fecha_vencimiento.localeCompare(a.fecha_vencimiento),
        );
      return {
        body: {
          status: 200,
          data: filtradas.map((d) => ({ ...d })),
          meta: { current_page: 1, last_page: 1, per_page: 25, total: filtradas.length },
        },
      };
    },

    "GET /finanzas/deudas/por-estudiante": ({ search }) => {
      const estado = search.get("estado") ?? "";
      const filtradas = deudas.filter((d) => {
        if (estado === "abiertas" && !["pendiente", "parcial"].includes(d.estado)) return false;
        if (estado && estado !== "abiertas" && d.estado !== estado) return false;
        return true;
      });
      const gruposMap = new Map();
      for (const d of filtradas) {
        const clave = d.estudiante_id ? `e-${d.estudiante_id}` : `r-${d.representante_id}`;
        if (!gruposMap.has(clave)) {
          gruposMap.set(clave, {
            clave,
            estudiante: d.estudiante,
            representante: d.representante,
            deudas_count: 0,
            abiertas_count: 0,
            vencidas_count: 0,
            pagadas_count: 0,
            saldo_pendiente_usd_centavos: 0,
            saldo_pendiente_ves_centavos: 0,
            deudas: [],
          });
        }
        const g = gruposMap.get(clave);
        g.deudas_count += 1;
        if (["pendiente", "parcial"].includes(d.estado)) {
          g.abiertas_count += 1;
          if (d.moneda === "VES") g.saldo_pendiente_ves_centavos += d.saldo_pendiente_centavos;
          else g.saldo_pendiente_usd_centavos += d.saldo_pendiente_centavos;
        }
        if (d.vencida) g.vencidas_count += 1;
        if (d.estado === "pagada") g.pagadas_count += 1;
        g.deudas.push({
          id: d.id,
          lote_id: d.lote_id,
          tipo: d.tipo,
          descripcion: d.descripcion,
          mes_correspondiente: d.mes_correspondiente,
          moneda: d.moneda,
          monto: d.monto,
          saldo_pendiente: d.saldo_pendiente,
          saldo_pendiente_centavos: d.saldo_pendiente_centavos,
          estado: d.estado,
          vencida: d.vencida,
          fecha_vencimiento: d.fecha_vencimiento,
        });
      }
      const items = Array.from(gruposMap.values()).map((g) => {
        g.deudas.sort((a, b) => a.fecha_vencimiento.localeCompare(b.fecha_vencimiento));
        return {
          ...g,
          saldo_pendiente_usd: fromCents(g.saldo_pendiente_usd_centavos),
          saldo_pendiente_ves: fromCents(g.saldo_pendiente_ves_centavos),
          equivalente_ves_centavos: null,
          equivalente_ves: null,
          primera_vencimiento: g.deudas[0]?.fecha_vencimiento ?? null,
        };
      });
      return {
        body: {
          status: 200,
          data: items,
          meta: { current_page: 1, last_page: 1, per_page: 25, total: items.length },
        },
      };
    },

    "GET /finanzas/deudas/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const found = deudas.find((d) => d.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "Deuda no encontrada." } };
      return { body: { status: 200, data: { ...found, abonos: [...found.abonos] } } };
    },

    "POST /finanzas/deudas": ({ body }) => {
      const montoCent = toCents(body.monto);
      const descCent = body.descuento ? toCents(body.descuento) : 0;
      const netoCent = montoCent - descCent;
      const nueva = {
        id: nextDeudaId++,
        lote_id: null,
        concepto_id: body.concepto_id ?? null,
        periodo_escolar_id: body.periodo_escolar_id ?? 1,
        estudiante_id: body.estudiante_id ?? null,
        representante_id: body.representante_id ?? 70,
        tipo: body.tipo,
        descripcion: body.descripcion,
        mes_correspondiente: body.mes_correspondiente ?? null,
        moneda: body.moneda,
        monto_original_centavos: montoCent,
        monto_original: fromCents(montoCent),
        descuento_centavos: descCent,
        descuento: fromCents(descCent),
        monto_centavos: netoCent,
        monto: fromCents(netoCent),
        pagado_centavos: 0,
        pagado: "0.00",
        saldo_pendiente_centavos: netoCent,
        saldo_pendiente: fromCents(netoCent),
        equivalente_ves_centavos: null,
        equivalente_ves: null,
        estado: "pendiente",
        vencida: false,
        fecha_emision: body.fecha_emision,
        fecha_vencimiento: body.fecha_vencimiento,
        pagada_at: null,
        motivo_ajuste: body.motivo_ajuste ?? null,
        anulada_at: null,
        estudiante: body.estudiante_id ? { id: 50, cedula: "V-30123456", nombre: "Sofía Pérez", becado: false } : null,
        representante: { id: 70, name: "Ana Pérez", username: "15000111", email: "ana@example.test" },
        periodo: { id: 1, nombre: "2026-2027" },
        abonos: [],
        monedero_saldo_centavos: 2500,
        monedero_saldo: "25.00",
        created_at: new Date().toISOString(),
      };
      deudas.unshift(nueva);
      return { status: 201, body: { status: 201, msg: "Deuda creada correctamente.", data: nueva } };
    },

    "POST /finanzas/deudas/{id}/abonos": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const deuda = deudas.find((d) => d.id === id);
      if (!deuda) return { status: 404, body: { status: 404, msg: "No encontrada" } };
      const montoCent = toCents(body.monto);
      deuda.pagado_centavos += montoCent;
      deuda.pagado = fromCents(deuda.pagado_centavos);
      deuda.saldo_pendiente_centavos = Math.max(0, deuda.monto_centavos - deuda.pagado_centavos);
      deuda.saldo_pendiente = fromCents(deuda.saldo_pendiente_centavos);
      deuda.estado = deuda.saldo_pendiente_centavos === 0 ? "pagada" : "parcial";
      deuda.vencida = deuda.estado === "pagada" ? false : deuda.vencida;
      const abono = {
        id: nextAbonoId++,
        deuda_id: deuda.id,
        origen: body.origen,
        monto_deuda_centavos: montoCent,
        monto_deuda: fromCents(montoCent),
        moneda_recibida: body.moneda_recibida ?? deuda.moneda,
        monto_recibido_centavos: montoCent,
        monto_recibido: fromCents(montoCent),
        tasa_bcv: null,
        referencia: body.referencia ?? null,
        observacion: body.observacion ?? null,
        registrado_por: { id: 1, name: "Administrador", username: "11111111" },
        anulado_at: null,
        created_at: new Date().toISOString(),
      };
      deuda.abonos.push(abono);
      return { status: 201, body: { status: 201, msg: "Abono registrado correctamente.", data: { deuda: { ...deuda }, abono } } };
    },

    "POST /finanzas/deudas/{id}/exonerar": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const deuda = deudas.find((d) => d.id === id);
      if (!deuda) return { status: 404, body: { status: 404, msg: "No encontrada" } };
      deuda.estado = "exonerada";
      deuda.vencida = false;
      deuda.motivo_ajuste = body.motivo;
      deuda.saldo_pendiente_centavos = 0;
      deuda.saldo_pendiente = "0.00";
      return { body: { status: 200, msg: "Deuda exonerada correctamente.", data: { ...deuda } } };
    },

    "POST /finanzas/deudas/{id}/anular": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const deuda = deudas.find((d) => d.id === id);
      if (!deuda) return { status: 404, body: { status: 404, msg: "No encontrada" } };
      deuda.estado = "anulada";
      deuda.vencida = false;
      deuda.motivo_ajuste = body.motivo;
      deuda.anulada_at = new Date().toISOString();
      return {
        body: {
          status: 200,
          msg: "Deuda anulada correctamente.",
          data: { deuda: { ...deuda }, reversos_monedero_count: 0, reversos_monedero_centavos: 0, reversos_monedero: "0.00" },
        },
      };
    },

    "GET /finanzas/lotes": () => ({
      body: {
        status: 200,
        data: lotes.map((l) => ({ ...l })),
        meta: { current_page: 1, last_page: 1, per_page: 20, total: lotes.length },
      },
    }),

    "GET /finanzas/lotes/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const found = lotes.find((l) => l.id === id);
      if (!found) return { status: 404, body: { status: 404, msg: "Lote no encontrado." } };
      return { body: { status: 200, data: { ...found } } };
    },

    "POST /finanzas/lotes/previsualizar": ({ body }) => {
      const unitCent = toCents(body.monto);
      return {
        body: {
          status: 200,
          data: {
            total_objetivo: 12,
            a_crear: 10,
            ya_facturadas: 1,
            becados_omitidos: 1,
            sin_representante_principal_count: 0,
            sin_representante_principal: [],
            moneda: body.moneda,
            monto_unitario_centavos: unitCent,
            monto_total_estimado_centavos: unitCent * 10,
            monto_total_estimado: fromCents(unitCent * 10),
          },
        },
      };
    },

    "POST /finanzas/lotes": ({ body }) => {
      const unitCent = toCents(body.monto);
      const nuevo = {
        id: nextLoteId++,
        periodo_escolar_id: body.periodo_escolar_id,
        concepto_id: body.concepto_id ?? null,
        origen: "manual",
        tipo: body.tipo,
        descripcion: body.descripcion,
        mes_correspondiente: body.mes_correspondiente ?? null,
        moneda: body.moneda,
        monto_centavos: unitCent,
        monto: fromCents(unitCent),
        fecha_emision: body.fecha_emision,
        fecha_vencimiento: body.fecha_vencimiento,
        alcance: body.alcance,
        estado: "pendiente",
        total_objetivo: 10,
        creadas: 0,
        omitidas: 0,
        fallidas: 0,
        deudas_pagadas_count: 0,
        deudas_abiertas_count: 0,
        deudas_exoneradas_count: 0,
        detalle_incidencias: [],
        error: null,
        periodo: { id: 1, nombre: "2026-2027" },
        solicitado_por: { id: 1, name: "Administrador", username: "11111111" },
        completado_at: null,
        created_at: new Date().toISOString(),
      };
      lotes.unshift(nuevo);
      return { status: 202, body: { status: 202, msg: "Lote de deudas encolado correctamente.", data: nuevo } };
    },

    "GET /academico/planes-estudio": () => ({ body: { status: 200, data: PLANES_FIXTURE } }),
    "GET /academico/periodos": () => ({ body: { status: 200, data: PERIODOS_FIXTURE } }),
    "GET /academico/secciones": () => ({ body: { status: 200, data: SECCIONES_FIXTURE } }),
    "GET /estudiantes": () => ({
      body: {
        status: 200,
        data: ESTUDIANTES_FIXTURE,
        meta: { current_page: 1, last_page: 1, per_page: 10, total: ESTUDIANTES_FIXTURE.length },
      },
    }),

    ...buildMonederoMorosidadRoutes(),
    ...buildPagosRoutes(),

    ...overrides,
  });
}
