/** `GET /finanzas/deudas/{id}` — detalle de una deuda con sus abonos y saldo de monedero. */
export const getDeuda = (builder) =>
  builder.query({
    query: (id) => `/finanzas/deudas/${id}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_res, _err, id) => [{ type: "Deuda", id }, "Deuda"],
  });
