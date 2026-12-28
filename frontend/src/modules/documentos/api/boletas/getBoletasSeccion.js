/** `GET /documentos/boletas/secciones/:seccionId` — resumen y filas de boletas de una sección. */
export const getBoletasSeccion = (builder) =>
  builder.query({
    query: (seccionId) => `/documentos/boletas/secciones/${seccionId}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, seccionId) => [
      { type: "Boleta", id: Number(seccionId) },
      { type: "Boleta", id: "LIST" },
    ],
  });
