/** `GET /notas/secciones/:seccionId/sabana` — matriz consolidada anual de la sección. */
export const getSabanaSeccion = (builder) =>
  builder.query({
    query: (seccionId) => `/notas/secciones/${seccionId}/sabana`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, seccionId) => [{ type: "Sabana", id: Number(seccionId) }],
  });
