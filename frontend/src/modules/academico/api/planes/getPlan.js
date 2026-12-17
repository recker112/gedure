/** `GET /academico/planes-estudio/:id` — ficha con grados y pensum completo. */
export const getPlan = (builder) =>
  builder.query({
    query: (id) => `/academico/planes-estudio/${id}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, id) => [{ type: "PlanEstudio", id }],
  });
