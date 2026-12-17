/**
 * `GET /academico/periodos/:id` — ficha de un periodo escolar con sus 3 lapsos.
 */
export const getPeriodo = (builder) =>
  builder.query({
    query: (id) => `/academico/periodos/${id}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, id) => [{ type: "Periodo", id }],
  });
