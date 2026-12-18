/**
 * `GET /notas/cuaderno/secciones/:seccionId/materias/:materiaId/lapsos/:lapsoId` —
 * matriz del cuaderno de evaluaciones parciales del lapso.
 */
export const getCuadernoLapso = (builder) =>
  builder.query({
    query: ({ seccionId, materiaId, lapsoId }) =>
      `/notas/cuaderno/secciones/${seccionId}/materias/${materiaId}/lapsos/${lapsoId}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, { seccionId, materiaId, lapsoId }) => [
      { type: "Cuaderno", id: `CUADERNO-${seccionId}-${materiaId}-${lapsoId}` },
    ],
  });
