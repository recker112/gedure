/**
 * `GET /academico/periodos` — lista periodos escolares con sus 3 lapsos.
 */
export const getPeriodos = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      if (params?.estado) search.set("estado", String(params.estado));
      const qs = search.toString();
      return qs ? `/academico/periodos?${qs}` : "/academico/periodos";
    },
    transformResponse: (res) => res?.data ?? [],
    providesTags: (result) => [
      ...(result ?? []).map(({ id }) => ({ type: "Periodo", id })),
      { type: "Periodo", id: "LIST" },
    ],
  });
