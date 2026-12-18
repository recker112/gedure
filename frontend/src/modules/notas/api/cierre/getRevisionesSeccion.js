/** `GET /notas/secciones/:seccionId/revisiones` — materias en revisión y pendientes. */
export const getRevisionesSeccion = (builder) =>
  builder.query({
    query: (seccionId) => `/notas/secciones/${seccionId}/revisiones`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, seccionId) => [{ type: "Sabana", id: `REV-${seccionId}` }],
  });
