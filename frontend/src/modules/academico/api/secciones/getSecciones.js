/** `GET /academico/secciones` — listado de secciones con filtros opcionales. */
export const getSecciones = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(params ?? {})) {
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      }
      const qs = search.toString();
      return qs ? `/academico/secciones?${qs}` : "/academico/secciones";
    },
    transformResponse: (res) => res?.data ?? [],
    providesTags: (result = []) => [
      ...result.map(({ id }) => ({ type: "Seccion", id })),
      { type: "Seccion", id: "LIST" },
    ],
  });
