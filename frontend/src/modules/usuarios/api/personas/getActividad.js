/**
 * `GET /usuarios/{id}/actividad` — bitácora paginada por cursor (20 por página).
 */
export const getActividad = (builder) =>
  builder.infiniteQuery({
    infiniteQueryOptions: {
      initialPageParam: null,
      getNextPageParam: (lastPage) => lastPage?.next_cursor ?? undefined,
    },
    query: ({ queryArg, pageParam }) => {
      const { id, tipo } = queryArg;
      const search = new URLSearchParams();
      if (tipo) search.set("tipo", tipo);
      if (pageParam) search.set("cursor", pageParam);
      const qs = search.toString();
      return qs ? `/usuarios/${id}/actividad?${qs}` : `/usuarios/${id}/actividad`;
    },
    transformResponse: (res) => ({
      items: res?.data ?? [],
      next_cursor: res?.next_cursor ?? null,
    }),
    providesTags: (_result, _error, queryArg) => [{ type: "Actividad", id: Number(queryArg.id) }],
  });
