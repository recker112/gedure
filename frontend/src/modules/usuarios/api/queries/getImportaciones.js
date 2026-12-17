/**
 * `GET /importaciones` — historial paginado de importaciones (más recientes primero).
 */
export const getImportaciones = (builder) =>
  builder.query({
    query: (params = {}) => ({ url: "/importaciones", params }),
    transformResponse: (response) => ({
      items: response?.data ?? [],
      meta: response?.meta ?? { current_page: 1, last_page: 1, per_page: 15, total: 0, from: null, to: null },
    }),
    providesTags: (result) =>
      result
        ? [
            { type: "Importacion", id: "LIST" },
            ...result.items.map(({ id }) => ({ type: "Importacion", id })),
          ]
        : [{ type: "Importacion", id: "LIST" }],
  });
