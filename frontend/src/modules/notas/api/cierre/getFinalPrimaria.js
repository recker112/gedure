/** `GET /notas/secciones/:seccionId/final-primaria` — literales y sugerencia anual de Primaria. */
export const getFinalPrimaria = (builder) =>
  builder.query({
    query: (seccionId) => `/notas/secciones/${seccionId}/final-primaria`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, seccionId) => [{ type: "Sabana", id: `PRIM-${seccionId}` }],
  });
