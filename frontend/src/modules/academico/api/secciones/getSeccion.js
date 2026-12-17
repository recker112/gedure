/** `GET /academico/secciones/:id` — detalle de sección con pensum, asignaciones e inscripciones activas. */
export const getSeccion = (builder) =>
  builder.query({
    query: (id) => `/academico/secciones/${id}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, id) => [{ type: "Seccion", id: Number(id) }],
  });
