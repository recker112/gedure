/** `GET /academico/materias` — catálogo único de materias ordenado por nombre. */
export const getMaterias = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      if (params?.q) search.set("q", String(params.q));
      if (params?.activa !== undefined && params?.activa !== "" && params?.activa !== null) {
        search.set("activa", String(params.activa));
      }
      const qs = search.toString();
      return qs ? `/academico/materias?${qs}` : "/academico/materias";
    },
    transformResponse: (res) => res?.data ?? [],
    providesTags: (result) => [
      ...(result ?? []).map(({ id }) => ({ type: "Materia", id })),
      { type: "Materia", id: "LIST" },
    ],
  });
