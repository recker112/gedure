/**
 * `GET /notas/secciones/:seccionId/materias/:materiaId/lapsos/:lapsoId` —
 * planilla de carga de notas de un lapso con metadatos y lista de estudiantes.
 */
export const getPlanillaLapso = (builder) =>
  builder.query({
    query: ({ seccionId, materiaId, lapsoId }) =>
      `/notas/secciones/${seccionId}/materias/${materiaId}/lapsos/${lapsoId}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, { seccionId, materiaId, lapsoId }) => [
      { type: "Nota", id: `PLANILLA-${seccionId}-${materiaId}-${lapsoId}` },
    ],
  });
