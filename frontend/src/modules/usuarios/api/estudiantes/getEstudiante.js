/**
 * `GET /estudiantes/{id}` — ficha completa de un estudiante con sus representantes.
 */
export const getEstudiante = (builder) =>
  builder.query({
    query: (id) => `/estudiantes/${id}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, id) => [{ type: "Estudiante", id: Number(id) }],
  });
