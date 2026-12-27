const toCents = (val) => Math.round(Number(String(val).replace(",", ".")) * 100);
const fromCents = (cents) => (cents / 100).toFixed(2);

export const MONEDEROS_FIXTURE = [
  {
    user_id: 70,
    name: "Ana Pérez",
    username: "15000111",
    email: "ana@example.test",
    roles: ["representante"],
    moneda: "USD",
    saldo_centavos: 12000,
    saldo: "120.00",
    monedero_actualizado_at: "2026-12-18T14:00:00.000Z",
  },
  {
    user_id: 71,
    name: "Luis Gómez",
    username: "16000222",
    email: "luis@example.test",
    roles: ["representante"],
    moneda: "USD",
    saldo_centavos: 0,
    saldo: "0.00",
    monedero_actualizado_at: null,
  },
];

export const MOVIMIENTOS_FIXTURE = {
  70: [
    {
      id: 901,
      tipo: "credito_manual",
      direccion: "credito",
      monto_centavos: 2000,
      monto: "20.00",
      saldo_anterior_centavos: 10000,
      saldo_anterior: "100.00",
      saldo_posterior_centavos: 12000,
      saldo_posterior: "120.00",
      moneda_recibida: "VES",
      monto_recibido_centavos: 1894806,
      monto_recibido: "18948.06",
      tasa_bcv_x10000: 9474028,
      tasa_bcv: "947.4028",
      deuda_id: null,
      deuda: null,
      contraparte: null,
      referencia: "TRF-001",
      descripcion: "Recarga adelantada por transferencia",
      registrado_por: { id: 1, name: "Administrador", username: "11111111" },
      created_at: "2026-12-18T14:00:00.000Z",
    },
  ],
  71: [],
};

export const MOROSIDAD_FIXTURE = [
  {
    estudiante_id: 50,
    cedula: "V-30123456",
    nombre: "Sofía Pérez",
    seccion: "1er grado A",
    representante: { id: 70, name: "Ana Pérez", username: "15000111" },
    deudas_vencidas_count: 1,
    monto_vencido_usd_centavos: 2000,
    monto_vencido_usd: "20.00",
    monto_vencido_ves_centavos: 0,
    monto_vencido_ves: "0.00",
    bloqueada: true,
    exencion_activa: null,
  },
];

/**
 * Handlers stateful de monederos y morosidad para `serveFinanzas`.
 */
export function buildMonederoMorosidadRoutes() {
  const cuentas = MONEDEROS_FIXTURE.map((c) => ({ ...c, roles: [...c.roles] }));
  const movimientos = Object.fromEntries(
    Object.entries(MOVIMIENTOS_FIXTURE).map(([uid, list]) => [uid, list.map((m) => ({ ...m }))]),
  );
  const morosos = MOROSIDAD_FIXTURE.map((m) => ({ ...m, representante: { ...m.representante } }));
  let nextMovId = 1000;
  let nextExencionId = 300;
  const TASA_X10000 = 9474028;

  return {
    "GET /finanzas/monederos": ({ search }) => {
      const q = (search.get("search") ?? "").toLowerCase();
      const conSaldo = search.get("con_saldo") ?? "";
      const filtradas = cuentas.filter((c) => {
        if (q && !`${c.name} ${c.username} ${c.email ?? ""}`.toLowerCase().includes(q)) return false;
        if (conSaldo === "true" && c.saldo_centavos <= 0) return false;
        if (conSaldo === "false" && c.saldo_centavos > 0) return false;
        return true;
      });
      return {
        body: {
          status: 200,
          data: filtradas.map((c) => ({ ...c })),
          meta: { current_page: 1, last_page: 1, per_page: 25, total: filtradas.length },
        },
      };
    },

    "GET /finanzas/monederos/{userId}": ({ path, search }) => {
      const userId = Number.parseInt(path.split("/")[3], 10);
      const cuenta = cuentas.find((c) => c.user_id === userId);
      if (!cuenta) return { status: 404, body: { status: 404, msg: "Cuenta no encontrada." } };
      const tipo = search.get("tipo") ?? "";
      const direccion = search.get("direccion") ?? "";
      const list = (movimientos[userId] ?? []).filter((m) => {
        if (tipo && m.tipo !== tipo) return false;
        if (direccion && m.direccion !== direccion) return false;
        return true;
      });
      const equivVes = Math.round((cuenta.saldo_centavos * TASA_X10000) / 10000);
      return {
        body: {
          status: 200,
          data: {
            cuenta: {
              ...cuenta,
              estado: "activo",
              equivalente_ves_centavos: equivVes,
              equivalente_ves: fromCents(equivVes),
            },
            tasa_vigente: {
              tasa_x10000: TASA_X10000,
              tasa: "947.4028",
              fecha_valor: "2026-12-21",
            },
            movimientos: list,
          },
          meta: { current_page: 1, last_page: 1, per_page: 25, total: list.length },
        },
      };
    },

    "POST /finanzas/monederos/{userId}/ajuste": ({ path, body }) => {
      const userId = Number.parseInt(path.split("/")[3], 10);
      const cuenta = cuentas.find((c) => c.user_id === userId);
      if (!cuenta) return { status: 404, body: { status: 404, msg: "Cuenta no encontrada." } };
      const esCredito = body.direccion === "credito";
      const esVes = body.moneda_recibida === "VES" && body.monto_recibido;
      const tasaX = body.tasa_bcv ? Math.round(Number(String(body.tasa_bcv).replace(",", ".")) * 10000) : TASA_X10000;
      const montoUsdCent = esVes
        ? Math.round((toCents(body.monto_recibido) * 10000) / tasaX)
        : toCents(body.monto);
      const anterior = cuenta.saldo_centavos;
      cuenta.saldo_centavos = esCredito ? anterior + montoUsdCent : Math.max(0, anterior - montoUsdCent);
      cuenta.saldo = fromCents(cuenta.saldo_centavos);
      const mov = {
        id: nextMovId++,
        tipo: esCredito ? "credito_manual" : "debito_manual",
        direccion: body.direccion,
        monto_centavos: montoUsdCent,
        monto: fromCents(montoUsdCent),
        saldo_anterior_centavos: anterior,
        saldo_anterior: fromCents(anterior),
        saldo_posterior_centavos: cuenta.saldo_centavos,
        saldo_posterior: cuenta.saldo,
        moneda_recibida: esCredito ? body.moneda_recibida ?? "USD" : null,
        monto_recibido_centavos: esVes ? toCents(body.monto_recibido) : esCredito ? montoUsdCent : null,
        monto_recibido: esVes ? fromCents(toCents(body.monto_recibido)) : esCredito ? fromCents(montoUsdCent) : null,
        tasa_bcv_x10000: esCredito ? tasaX : null,
        tasa_bcv: esCredito ? (tasaX / 10000).toFixed(4) : null,
        referencia: body.referencia ?? null,
        descripcion: body.descripcion,
        registrado_por: { id: 1, name: "Administrador", username: "11111111" },
        created_at: new Date().toISOString(),
      };
      movimientos[userId] = [mov, ...(movimientos[userId] ?? [])];
      return {
        status: 201,
        body: {
          status: 201,
          msg: "Ajuste registrado en el monedero.",
          data: {
            saldo_centavos: cuenta.saldo_centavos,
            saldo: cuenta.saldo,
            movimiento: mov,
            abonos_aplicados_count: body.auto_aplicar_deudas ? 1 : 0,
          },
        },
      };
    },

    "POST /finanzas/monederos/transferir": ({ body }) => {
      const origen = cuentas.find((c) => c.user_id === Number(body.origen_user_id));
      const destino = cuentas.find((c) => c.user_id === Number(body.destino_user_id));
      if (!origen || !destino) return { status: 404, body: { status: 404, msg: "Cuenta no encontrada." } };
      const montoCent = toCents(body.monto);
      origen.saldo_centavos = Math.max(0, origen.saldo_centavos - montoCent);
      origen.saldo = fromCents(origen.saldo_centavos);
      destino.saldo_centavos += montoCent;
      destino.saldo = fromCents(destino.saldo_centavos);
      return {
        status: 201,
        body: {
          status: 201,
          msg: "Transferencia realizada correctamente.",
          data: {
            origen_saldo_centavos: origen.saldo_centavos,
            origen_saldo: origen.saldo,
            destino_saldo_centavos: destino.saldo_centavos,
            destino_saldo: destino.saldo,
          },
        },
      };
    },

    "GET /finanzas/morosidad": ({ search }) => {
      const q = (search.get("search") ?? "").toLowerCase();
      const estado = search.get("estado") ?? "";
      const filtrados = morosos.filter((m) => {
        if (q && !`${m.nombre} ${m.cedula}`.toLowerCase().includes(q)) return false;
        if (estado === "exenta" && !m.exencion_activa) return false;
        if (estado === "retenida" && m.exencion_activa) return false;
        return true;
      });
      return {
        body: {
          status: 200,
          politica: {
            bloquear_boletas_por_mora: true,
            dias_gracia_mora: 5,
            umbral_deudas_vencidas_bloqueo: 1,
            bloquear_alcance: "estudiante",
          },
          data: filtrados.map((m) => ({ ...m })),
          meta: { current_page: 1, last_page: 1, per_page: 25, total: filtrados.length },
        },
      };
    },

    "POST /finanzas/exenciones": ({ body }) => {
      const fila = morosos.find((m) => m.estudiante_id === Number(body.estudiante_id));
      const exencion = {
        id: nextExencionId++,
        estudiante_id: Number(body.estudiante_id),
        hasta_fecha: body.hasta_fecha ?? null,
        motivo: body.motivo,
        activa: true,
        otorgada_por: { id: 1, name: "Administrador", username: "11111111" },
        revocada_at: null,
        created_at: new Date().toISOString(),
      };
      if (fila) {
        fila.bloqueada = false;
        fila.exencion_activa = {
          id: exencion.id,
          hasta_fecha: exencion.hasta_fecha,
          motivo: exencion.motivo,
          otorgada_por: "Administrador",
          created_at: exencion.created_at,
        };
      }
      return { status: 201, body: { status: 201, msg: "Exención de morosidad otorgada.", data: exencion } };
    },

    "DELETE /finanzas/exenciones/{id}": ({ path }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const fila = morosos.find((m) => m.exencion_activa?.id === id);
      if (!fila) return { status: 404, body: { status: 404, msg: "Exención no encontrada." } };
      fila.exencion_activa = null;
      fila.bloqueada = true;
      return { body: { status: 200, msg: "Exención de morosidad revocada.", data: { id, activa: false } } };
    },
  };
}
