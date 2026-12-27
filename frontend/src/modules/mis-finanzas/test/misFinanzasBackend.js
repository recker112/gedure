import { serveAuth } from "../../../test/authBackend";

const toCents = (val) => Math.round(Number(String(val).replace(",", ".")) * 100);
const fromCents = (cents) => (cents / 100).toFixed(2);

/**
 * Simula los 6 endpoints de `/mis-finanzas/*` con estado fresco por test.
 */
export function serveMisFinanzas({ permitirTransferencia = false, overrides = {} } = {}) {
  let saldoCentavos = 5000;
  const deudas = [
    {
      id: 1,
      tipo: "mensualidad",
      descripcion: "Mensualidad Mayo 2026",
      mes_correspondiente: "2026-05",
      moneda: "USD",
      monto_centavos: 2000,
      monto: "20.00",
      saldo_pendiente_centavos: 2000,
      saldo_pendiente: "20.00",
      equivalente_ves: "18948.06",
      estado: "pendiente",
      vencida: true,
      fecha_vencimiento: "2026-05-05",
      estudiante: { id: 10, nombre: "Sofía Ramírez", cedula: "V-30123456" },
    },
    {
      id: 2,
      tipo: "mensualidad",
      descripcion: "Mensualidad Julio 2026",
      mes_correspondiente: "2026-07",
      moneda: "USD",
      monto_centavos: 2000,
      monto: "20.00",
      saldo_pendiente_centavos: 2000,
      saldo_pendiente: "20.00",
      equivalente_ves: "18948.06",
      estado: "pendiente",
      vencida: false,
      fecha_vencimiento: "2026-07-05",
      estudiante: { id: 11, nombre: "Diego Ramírez", cedula: "V-31123456" },
    },
    {
      id: 3,
      tipo: "mensualidad",
      descripcion: "Mensualidad Abril 2026",
      mes_correspondiente: "2026-04",
      moneda: "USD",
      monto_centavos: 2000,
      monto: "20.00",
      saldo_pendiente_centavos: 0,
      saldo_pendiente: "0.00",
      equivalente_ves: null,
      estado: "pagada",
      vencida: false,
      fecha_vencimiento: "2026-04-05",
      estudiante: { id: 10, nombre: "Sofía Ramírez", cedula: "V-30123456" },
    },
  ];

  const movimientos = [
    {
      id: 101,
      tipo: "credito_manual",
      direccion: "credito",
      monto_centavos: 5000,
      monto: "50.00",
      saldo_posterior: "50.00",
      moneda_recibida: "VES",
      monto_recibido: "47370.14",
      tasa_bcv: "947.4028",
      descripcion: "Recarga adelantada",
      referencia: "PM-123",
      created_at: "2026-12-18T14:00:00.000Z",
    },
  ];

  return serveAuth({
    "GET /mis-finanzas/resumen": () => {
      const abiertas = deudas.filter((d) => ["pendiente", "parcial"].includes(d.estado));
      const vencidas = abiertas.filter((d) => d.vencida);
      const pendienteCent = abiertas.reduce((acc, d) => acc + d.saldo_pendiente_centavos, 0);
      const vencidoCent = vencidas.reduce((acc, d) => acc + d.saldo_pendiente_centavos, 0);
      return {
        body: {
          status: 200,
          data: {
            moneda_monedero: "USD",
            saldo_centavos: saldoCentavos,
            saldo: fromCents(saldoCentavos),
            equivalente_ves: fromCents(Math.round((saldoCentavos * 9474028) / 10000)),
            pendiente_usd_centavos: pendienteCent,
            pendiente_usd: fromCents(pendienteCent),
            pendiente_ves_centavos: 0,
            pendiente_ves: "0.00",
            vencido_usd_centavos: vencidoCent,
            vencido_usd: fromCents(vencidoCent),
            vencido_ves_centavos: 0,
            vencido_ves: "0.00",
            deudas_abiertas_count: abiertas.length,
            deudas_vencidas_count: vencidas.length,
            dias_gracia_mora: 5,
            permitir_transferencia_monedero: permitirTransferencia,
            tasa_vigente: {
              tasa_x10000: 9474028,
              tasa: "947.4028",
              fecha_valor: "2026-12-21",
            },
            estudiantes: [
              { id: 10, nombre: "Sofía Ramírez", cedula: "V-30123456" },
              { id: 11, nombre: "Diego Ramírez", cedula: "V-31123456" },
            ],
            estudiantes_bloqueados: vencidas.length > 0
              ? [{ id: 10, nombre: "Sofía Ramírez", cedula: "V-30123456" }]
              : [],
          },
        },
      };
    },

    "GET /mis-finanzas/deudas": ({ search }) => {
      const estado = search.get("estado") ?? "";
      const estId = search.get("estudiante_id") ? Number(search.get("estudiante_id")) : null;
      const filtradas = deudas.filter((d) => {
        if (estado === "abiertas" && !["pendiente", "parcial"].includes(d.estado)) return false;
        if (estado === "cerradas" && !["pagada", "exonerada", "anulada"].includes(d.estado)) return false;
        if (estId && d.estudiante?.id !== estId) return false;
        return true;
      });
      return {
        body: {
          status: 200,
          data: filtradas.map((d) => ({ ...d })),
          meta: { current_page: 1, last_page: 1, per_page: 25, total: filtradas.length },
        },
      };
    },

    "POST /mis-finanzas/deudas/{id}/pagar": ({ path, body }) => {
      const id = Number.parseInt(path.split("/")[3], 10);
      const deuda = deudas.find((d) => d.id === id);
      if (!deuda) return { status: 404, body: { status: 404, msg: "No encontrada." } };
      const montoCent = toCents(body.monto);
      saldoCentavos = Math.max(0, saldoCentavos - montoCent);
      deuda.saldo_pendiente_centavos = Math.max(0, deuda.saldo_pendiente_centavos - montoCent);
      deuda.saldo_pendiente = fromCents(deuda.saldo_pendiente_centavos);
      deuda.estado = deuda.saldo_pendiente_centavos === 0 ? "pagada" : "parcial";
      deuda.vencida = deuda.estado === "pagada" ? false : deuda.vencida;
      movimientos.unshift({
        id: 200 + movimientos.length,
        tipo: "pago_deuda",
        direccion: "debito",
        monto_centavos: montoCent,
        monto: fromCents(montoCent),
        saldo_posterior: fromCents(saldoCentavos),
        descripcion: `Pago ${deuda.descripcion}`,
        created_at: new Date().toISOString(),
      });
      return { status: 201, body: { status: 201, msg: "Pago realizado correctamente.", data: { deuda } } };
    },

    "GET /mis-finanzas/movimientos": () => ({
      body: {
        status: 200,
        data: movimientos.map((m) => ({ ...m })),
        meta: { current_page: 1, last_page: 1, per_page: 25, total: movimientos.length },
      },
    }),

    "GET /mis-finanzas/transferencias/destinatario": ({ search }) => {
      const id = search.get("identificador");
      if (id === "V-29111222") {
        return { body: { status: 200, data: { id: 99, name: "Elena Mora", username: "V-29111222" } } };
      }
      return { status: 404, body: { status: 404, msg: "No encontrado." } };
    },

    "POST /mis-finanzas/transferencias": ({ body }) => {
      const montoCent = toCents(body.monto);
      saldoCentavos = Math.max(0, saldoCentavos - montoCent);
      return {
        status: 201,
        body: {
          status: 201,
          msg: "Transferencia realizada correctamente.",
          data: { origen_saldo_centavos: saldoCentavos, origen_saldo: fromCents(saldoCentavos) },
        },
      };
    },

    ...overrides,
  });
}
