/** `GET /finanzas/pagos/:id` — detalle de pago con candidatos sugeridos y tasa BCV. */
export const getPagoReportado = (builder) =>
  builder.query({
    query: (id) => `/finanzas/pagos/${id}`,
    transformResponse: (res) => ({
      pago: res?.data ?? null,
      candidatos: res?.candidatos ?? [],
      tasa_sugerida: res?.tasa_sugerida ?? null,
    }),
    providesTags: (_res, _err, id) => [{ type: "PagoReportado", id }],
  });
