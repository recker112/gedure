/**
 * `GET /estudiantes` — listado paginado con filtros `q`, `estado`,
 * `sin_representante`, `page` y `per_page`.
 */
export const getEstudiantes = (builder) =>
  builder.query({
    query: (params = {}) => ({ url: "/estudiantes", params }),
    transformResponse: (res) => ({
      items: res?.data ?? [],
      meta: res?.meta ?? { current_page: 1, last_page: 1, per_page: 25, total: 0, from: null, to: null },
    }),
    providesTags: (result) => [
      ...(result?.items ?? []).map((item) => ({ type: "Estudiante", id: Number(item.id) })),
      { type: "Estudiante", id: "LIST" },
    ],
  });
