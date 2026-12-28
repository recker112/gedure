/** `GET /finanzas/lotes/{id}` — estado y progreso de un lote de deudas. */
export const getLoteDeuda = (builder) =>
  builder.query({
    query: (id) => `/finanzas/lotes/${id}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_res, _err, id) => [{ type: "DeudaLote", id }],
  });
