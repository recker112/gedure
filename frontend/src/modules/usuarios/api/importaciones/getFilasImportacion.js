/**
 * `GET /importaciones/{id}/filas` — filas paginadas y filtrables por `estado`.
 */
export const getFilasImportacion = (builder) =>
  builder.query({
    query: ({ id, estado, page = 1, per_page = 25 }) => ({
      url: `/importaciones/${id}/filas`,
      params: {
        ...(estado ? { estado } : {}),
        page,
        per_page,
      },
    }),
    transformResponse: (response) => ({
      items: response?.data ?? [],
      meta: response?.meta ?? { current_page: 1, last_page: 1, per_page: 25, total: 0, from: null, to: null },
    }),
    providesTags: (_result, _error, { id }) => [{ type: "Importacion", id: `FILAS-${id}` }],
  });
