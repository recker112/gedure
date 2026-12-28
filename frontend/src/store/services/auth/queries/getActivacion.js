/**
 * `GET /auth/activacion/{token}` — verifica el enlace de activación y devuelve
 * `{ name, email }` (correo enmascarado). 404 si no existe, 410 si ya no sirve.
 */
export const getActivacion = (builder) =>
  builder.query({
    query: (token) => `/auth/activacion/${encodeURIComponent(token)}`,
    transformResponse: (res) => res?.data ?? null,
    keepUnusedDataFor: 0,
  });
