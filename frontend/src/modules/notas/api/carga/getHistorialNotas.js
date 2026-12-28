/**
 * `GET /notas/secciones/:seccionId/historial` — bitácora inmutable de cambios
 * de notas, paginada por cursor.
 */
export const getHistorialNotas = (builder) =>
  builder.infiniteQuery({
    infiniteQueryOptions: {
      initialPageParam: null,
      getNextPageParam: (lastPage) => lastPage?.next_cursor ?? undefined,
    },
    query: ({ queryArg, pageParam }) => {
      const { seccionId, materia_id, lapso_id, inscripcion_id } = queryArg;
      const search = new URLSearchParams();
      if (materia_id) search.set("materia_id", String(materia_id));
      if (lapso_id) search.set("lapso_id", String(lapso_id));
      if (inscripcion_id) search.set("inscripcion_id", String(inscripcion_id));
      if (pageParam) search.set("cursor", pageParam);
      const qs = search.toString();
      return qs
        ? `/notas/secciones/${seccionId}/historial?${qs}`
        : `/notas/secciones/${seccionId}/historial`;
    },
    transformResponse: (res) => ({
      items: res?.data ?? [],
      next_cursor: res?.next_cursor ?? null,
    }),
    providesTags: (_result, _error, queryArg) => [
      { type: "Nota", id: `HISTORIAL-${queryArg.seccionId}` },
    ],
  });
