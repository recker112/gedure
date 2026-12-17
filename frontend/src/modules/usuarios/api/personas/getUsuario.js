/**
 * `GET /usuarios/{id}` — ficha completa de una persona (también si está de baja).
 */
export const getUsuario = (builder) =>
  builder.query({
    query: (id) => `/usuarios/${id}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, id) => [{ type: "Usuario", id: Number(id) }],
  });
