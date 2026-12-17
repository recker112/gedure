/**
 * `GET /permisos` — catálogo de permisos agrupado por módulo.
 * Calcula el índice por módulo y la lista plana en `transformResponse`
 * para evitar recomputarlo en render.
 */
export const getPermisos = (builder) =>
  builder.query({
    query: () => "/permisos",
    transformResponse: (res) => {
      const groups = res?.data ?? [];
      const byModule = Object.fromEntries(groups.map(({ modulo, permissions }) => [modulo, permissions]));
      const all = groups.flatMap(({ permissions }) => permissions);
      return { groups, byModule, all };
    },
    providesTags: ["Permiso"],
  });
