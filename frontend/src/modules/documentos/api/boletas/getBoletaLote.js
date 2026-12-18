/** `GET /documentos/boletas/lotes/:loteId` — estado y progreso de un lote en cola. */
export const getBoletaLote = (builder) =>
  builder.query({
    query: (loteId) => `/documentos/boletas/lotes/${loteId}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, loteId) => [{ type: "Boleta", id: `LOTE-${loteId}` }],
  });
