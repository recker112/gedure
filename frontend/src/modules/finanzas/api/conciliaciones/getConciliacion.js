/** `GET /finanzas/conciliaciones/:id` — detalle y progreso de una conciliación en cola. */
export const getConciliacion = (builder) =>
  builder.query({
    query: (id) => `/finanzas/conciliaciones/${id}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_res, _err, id) => [{ type: "ConciliacionBancaria", id }],
  });
