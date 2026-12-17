/**
 * `GET /roles` — catálogo de roles con sus permisos actuales en BD.
 */
export const getRoles = (builder) =>
  builder.query({
    query: () => "/roles",
    transformResponse: (res) => res?.data ?? [],
    providesTags: ["Rol"],
  });
