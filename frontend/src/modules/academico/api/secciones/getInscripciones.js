/** `GET /academico/secciones/:seccionId/inscripciones` — inscripciones de una sección. */
export const getInscripciones = (builder) =>
  builder.query({
    query: ({ seccionId, estado = "activa" }) => {
      const qs = estado ? `?estado=${encodeURIComponent(estado)}` : "";
      return `/academico/secciones/${seccionId}/inscripciones${qs}`;
    },
    transformResponse: (res) => res?.data ?? [],
    providesTags: (result = [], _error, { seccionId }) => [
      ...result.map(({ id }) => ({ type: "Inscripcion", id })),
      { type: "Inscripcion", id: `SECCION_${seccionId}` },
    ],
  });
