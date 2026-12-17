/**
 * `GET /usuarios` — listado paginado de personas con filtros en servidor.
 */
export const getUsuarios = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      }
      const qs = search.toString();
      return qs ? `/usuarios?${qs}` : "/usuarios";
    },
    transformResponse: (res) => ({
      items: res?.data ?? [],
      meta: res?.meta ?? {
        current_page: 1,
        last_page: 1,
        per_page: 25,
        total: 0,
        from: null,
        to: null,
      },
    }),
    providesTags: (result) => [
      ...(result?.items ?? []).map(({ id }) => ({ type: "Usuario", id })),
      { type: "Usuario", id: "LIST" },
    ],
  });
