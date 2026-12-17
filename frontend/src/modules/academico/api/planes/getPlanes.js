/** `GET /academico/planes-estudio` — listado con grados ordenados y `pensum_count`. */
export const getPlanes = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      if (params?.nivel) search.set("nivel", String(params.nivel));
      if (params?.activo !== undefined && params?.activo !== "" && params?.activo !== null) {
        search.set("activo", String(params.activo));
      }
      const qs = search.toString();
      return qs ? `/academico/planes-estudio?${qs}` : "/academico/planes-estudio";
    },
    transformResponse: (res) => res?.data ?? [],
    providesTags: (result) => [
      ...(result ?? []).map(({ id }) => ({ type: "PlanEstudio", id })),
      { type: "PlanEstudio", id: "LIST" },
    ],
  });
