/**
 * `GET /usuarios/{id}/estudiantes` — estudiantes vinculados a una persona.
 */
export const getEstudiantesDeUsuario = (builder) =>
  builder.query({
    query: (userId) => `/usuarios/${userId}/estudiantes`,
    transformResponse: (res) => res?.data ?? [],
    providesTags: (result, _error, userId) => [
      ...(result ?? []).map((item) => ({ type: "Estudiante", id: Number(item.estudiante?.id) })),
      { type: "Usuario", id: Number(userId) },
      { type: "Estudiante", id: "LIST" },
    ],
  });
