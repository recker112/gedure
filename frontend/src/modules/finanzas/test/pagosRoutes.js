export const CUENTAS_BANCARIAS_FIXTURE = [
  {
    id: 1,
    banco_codigo: "0175",
    banco_nombre: "Banco Bicentenario del Pueblo (BDT)",
    titular: "U.E.P. A.P.E.P. La Candelaria",
    rif_titular: "J-12345678-9",
    numero_cuenta: "01750001230000123456",
    tipo_cuenta: "corriente",
    acepta_transferencia: true,
    acepta_pago_movil: true,
    pago_movil_telefono: "04141234567",
    pago_movil_documento: "J-12345678-9",
    parser_formato: "bicentenario",
    parser_config: null,
    activa: true,
    instrucciones: "Indicar cédula del representante.",
  },
];

export const PAGOS_FIXTURE = [
  {
    id: 1,
    representante_id: 70,
    cuenta_bancaria_id: 1,
    metodo: "pago_movil",
    banco_origen_codigo: "0108",
    banco_origen_nombre: "BBVA Provincial",
    referencia: "283745859",
    monto_ves_centavos: 108643,
    monto_ves: "1086.43",
    fecha_pago: "2026-12-18",
    telefono_origen: "04149998877",
    cedula_titular_origen: "V-15000111",
    observacion_representante: "Mensualidad diciembre",
    auto_aplicar_deudas: false,
    tiene_comprobante: false,
    comprobante_nombre: null,
    comprobante_mime: null,
    estado: "en_revision",
    tipo_verificacion: null,
    movimiento_bancario_id: null,
    monedero_movimiento_id: null,
    tasa_bcv_x10000: null,
    tasa_bcv: null,
    monto_usd_acreditado_centavos: null,
    monto_usd_acreditado: null,
    motivo_revision: "Coincidencia ambigua; requiere revisión manual.",
    motivo_rechazo: null,
    representante: { id: 70, name: "Ana Pérez", username: "15000111", email: "ana@example.test" },
    cuenta_bancaria: { id: 1, banco_codigo: "0175", banco_nombre: "Banco Bicentenario del Pueblo (BDT)", numero_cuenta: "01750001230000123456" },
    verificado_por: null,
    verificado_at: null,
    created_at: "2026-12-18T14:00:00.000Z",
  },
  {
    id: 2,
    representante_id: 71,
    cuenta_bancaria_id: 1,
    metodo: "transferencia",
    banco_origen_codigo: "0102",
    banco_origen_nombre: "Banco de Venezuela",
    referencia: "99887766",
    monto_ves_centavos: 200000,
    monto_ves: "2000.00",
    fecha_pago: "2026-12-19",
    telefono_origen: null,
    cedula_titular_origen: "V-16000222",
    observacion_representante: null,
    auto_aplicar_deudas: true,
    tiene_comprobante: false,
    comprobante_nombre: null,
    comprobante_mime: null,
    estado: "pendiente",
    tipo_verificacion: null,
    movimiento_bancario_id: null,
    monedero_movimiento_id: null,
    tasa_bcv_x10000: null,
    tasa_bcv: null,
    monto_usd_acreditado_centavos: null,
    monto_usd_acreditado: null,
    motivo_revision: null,
    motivo_rechazo: null,
    representante: { id: 71, name: "Luis Gómez", username: "16000222", email: "luis@example.test" },
    cuenta_bancaria: { id: 1, banco_codigo: "0175", banco_nombre: "Banco Bicentenario del Pueblo (BDT)", numero_cuenta: "01750001230000123456" },
    verificado_por: null,
    verificado_at: null,
    created_at: "2026-12-19T14:00:00.000Z",
  },
];

export const MOVIMIENTOS_BANCARIOS_FIXTURE = [
  {
    id: 10,
    cuenta_bancaria_id: 1,
    conciliacion_id: 1,
    fecha_movimiento: "2026-12-18",
    referencia: "29374638",
    referencia_secundaria: "283745859",
    banco_origen_codigo: "0108",
    monto_ves_centavos: 108643,
    monto_ves: "1086.43",
    descripcion: "Cr.Inm. 0108 283745859",
    estado: "disponible",
    motivo_ignorado: null,
    cuenta_bancaria: { id: 1, banco_codigo: "0175", banco_nombre: "Banco Bicentenario del Pueblo (BDT)", numero_cuenta: "01750001230000123456" },
    pago_reportado: null,
  },
];

export const CONCILIACIONES_FIXTURE = [
  {
    id: 1,
    cuenta_bancaria_id: 1,
    formato: "bicentenario",
    archivo_nombre: "estado_dic.csv",
    archivo_hash: "a".repeat(64),
    estado: "completado",
    total_filas: 1,
    movimientos_nuevos: 1,
    movimientos_duplicados: 0,
    pagos_conciliados: 0,
    pagos_ambiguos: 0,
    filas_invalidas: 0,
    detalle_incidencias: [],
    error: null,
    cuenta_bancaria: { id: 1, banco_codigo: "0175", banco_nombre: "Banco Bicentenario del Pueblo (BDT)", numero_cuenta: "01750001230000123456" },
    subido_por: { id: 1, name: "Administrador", username: "11111111" },
    completado_at: "2026-12-18T15:00:00.000Z",
    created_at: "2026-12-18T14:59:00.000Z",
  },
];

export function buildPagosRoutes() {
  const cuentas = CUENTAS_BANCARIAS_FIXTURE.map((c) => ({ ...c }));
  const pagos = PAGOS_FIXTURE.map((p) => ({ ...p }));
  const movimientos = MOVIMIENTOS_BANCARIOS_FIXTURE.map((m) => ({ ...m }));
  const conciliaciones = CONCILIACIONES_FIXTURE.map((c) => ({ ...c }));
  let nextCuentaId = 10;
  let nextConcId = 10;

  return {
    "GET /finanzas/cuentas-bancarias": ({ search }) => {
      const q = (search.get("search") ?? "").toLowerCase();
      const activa = search.get("activa") ?? "";
      const items = cuentas.filter((c) => {
        if (q && !`${c.banco_nombre} ${c.banco_codigo} ${c.numero_cuenta ?? ""}`.toLowerCase().includes(q)) return false;
        if (activa === "true" && !c.activa) return false;
        if (activa === "false" && c.activa) return false;
        return true;
      });
      return { body: { status: 200, data: items } };
    },

    "POST /finanzas/cuentas-bancarias": ({ body }) => {
      const nueva = { id: nextCuentaId++, ...body, activa: body.activa ?? true };
      cuentas.push(nueva);
      return { status: 201, body: { status: 201, msg: "Cuenta bancaria registrada correctamente.", data: nueva } };
    },

    "PUT /finanzas/cuentas-bancarias/{id}": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const idx = cuentas.findIndex((c) => c.id === id);
      if (idx === -1) return { status: 404, body: { status: 404, msg: "No encontrada" } };
      cuentas[idx] = { ...cuentas[idx], ...body };
      return { body: { status: 200, msg: "Cuenta bancaria actualizada correctamente.", data: cuentas[idx] } };
    },

    "GET /finanzas/pagos": ({ search }) => {
      const estado = search.get("estado") ?? "";
      const q = (search.get("search") ?? "").toLowerCase();
      const items = pagos.filter((p) => {
        if (estado === "por_revisar" && !["pendiente", "en_revision"].includes(p.estado)) return false;
        if (estado && estado !== "por_revisar" && p.estado !== estado) return false;
        if (q && !`${p.referencia} ${p.representante?.name ?? ""}`.toLowerCase().includes(q)) return false;
        return true;
      });
      const resumen = { pendiente: 0, en_revision: 0, verificado: 0, rechazado: 0, cancelado: 0 };
      for (const p of pagos) resumen[p.estado] = (resumen[p.estado] ?? 0) + 1;
      return {
        body: {
          status: 200,
          data: items,
          resumen,
          meta: { current_page: 1, last_page: 1, per_page: 25, total: items.length },
        },
      };
    },

    "GET /finanzas/pagos/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const pago = pagos.find((p) => p.id === id);
      if (!pago) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      const candidatos = movimientos.filter((m) => m.estado === "disponible" && m.monto_ves_centavos === pago.monto_ves_centavos);
      return {
        body: {
          status: 200,
          data: { ...pago },
          candidatos,
          tasa_sugerida: { id: 1, tasa_x10000: 543215, tasa: "54.3215", fecha_valor: "2026-12-18" },
        },
      };
    },

    "POST /finanzas/pagos/{id}/aprobar": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const pago = pagos.find((p) => p.id === id);
      if (!pago) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      pago.estado = "verificado";
      pago.tipo_verificacion = "manual";
      pago.tasa_bcv = body.tasa_bcv ?? "54.3215";
      pago.monto_usd_acreditado = "20.00";
      if (body.movimiento_bancario_id) {
        const mov = movimientos.find((m) => m.id === body.movimiento_bancario_id);
        if (mov) mov.estado = "conciliado";
      }
      return { body: { status: 200, msg: "Pago aprobado y acreditado al monedero correctamente.", data: { ...pago } } };
    },

    "POST /finanzas/pagos/{id}/rechazar": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const pago = pagos.find((p) => p.id === id);
      if (!pago) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      pago.estado = "rechazado";
      pago.motivo_rechazo = body.motivo_rechazo;
      return { body: { status: 200, msg: "Pago rechazado correctamente.", data: { ...pago } } };
    },

    "GET /finanzas/conciliaciones": () => ({
      body: {
        status: 200,
        data: conciliaciones,
        meta: { current_page: 1, last_page: 1, per_page: 20, total: conciliaciones.length },
      },
    }),

    "GET /finanzas/conciliaciones/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const item = conciliaciones.find((c) => c.id === id);
      if (!item) return { status: 404, body: { status: 404, msg: "No encontrada" } };
      return { body: { status: 200, data: { ...item } } };
    },

    "POST /finanzas/conciliaciones/previsualizar": () => ({
      body: {
        status: 200,
        data: {
          formato_usado: "bicentenario",
          columnas_detectadas: { fecha: "Fecha", referencia: "Referencia", credito: "Crédito" },
          total_filas: 1,
          creditos_validos: 1,
          nuevos_estimados: 1,
          duplicados_estimados: 0,
          filas_invalidas: 0,
          archivo_ya_cargado: false,
          muestra: [
            {
              fila: 4,
              fecha_movimiento: "2026-12-18",
              referencia: "29374638",
              referencia_secundaria: "283745859",
              banco_origen_codigo: "0108",
              monto_ves_centavos: 108643,
              monto_ves: "1086.43",
              descripcion: "Cr.Inm. 0108 283745859",
              duplicado: false,
            },
          ],
          incidencias: [],
        },
      },
    }),

    "POST /finanzas/conciliaciones": () => {
      const nueva = {
        id: nextConcId++,
        cuenta_bancaria_id: 1,
        formato: "bicentenario",
        archivo_nombre: "nuevo.csv",
        archivo_hash: "b".repeat(64),
        estado: "completado",
        total_filas: 1,
        movimientos_nuevos: 1,
        movimientos_duplicados: 0,
        pagos_conciliados: 1,
        pagos_ambiguos: 0,
        filas_invalidas: 0,
        detalle_incidencias: [],
        error: null,
        cuenta_bancaria: { id: 1, banco_codigo: "0175", banco_nombre: "Banco Bicentenario del Pueblo (BDT)" },
        created_at: new Date().toISOString(),
      };
      conciliaciones.unshift(nueva);
      return { status: 202, body: { status: 202, msg: "Conciliación bancaria encolada correctamente.", data: nueva } };
    },

    "POST /finanzas/conciliaciones/reconciliar": () => ({
      body: {
        status: 200,
        msg: "Re-conciliación ejecutada correctamente.",
        data: { conciliados: 0, ambiguos: 1, incidencias: [] },
      },
    }),

    "GET /finanzas/movimientos-bancarios": ({ search }) => {
      const estado = search.get("estado") ?? "";
      const items = movimientos.filter((m) => (!estado ? true : m.estado === estado));
      return {
        body: {
          status: 200,
          data: items,
          meta: { current_page: 1, last_page: 1, per_page: 25, total: items.length },
        },
      };
    },

    "POST /finanzas/movimientos-bancarios/{id}/ignorar": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const mov = movimientos.find((m) => m.id === id);
      if (!mov) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      mov.estado = "ignorado";
      mov.motivo_ignorado = body.motivo_ignorado;
      return { body: { status: 200, msg: "Movimiento bancario marcado como ignorado.", data: { ...mov } } };
    },

    "POST /finanzas/movimientos-bancarios/{id}/restaurar": ({ path }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const mov = movimientos.find((m) => m.id === id);
      if (!mov) return { status: 404, body: { status: 404, msg: "No encontrado" } };
      mov.estado = "disponible";
      mov.motivo_ignorado = null;
      return { body: { status: 200, msg: "Movimiento bancario restaurado a disponible.", data: { ...mov } } };
    },
  };
}
