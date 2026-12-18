/** `GET /documentos/oficiales/:documentoId` — detalle y estado de un documento emitido. */
export const getDocumentoOficial = (builder) =>
  builder.query({
    query: (documentoId) => `/documentos/oficiales/${documentoId}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, documentoId) => [{ type: "DocumentoOficial", id: Number(documentoId) }],
  });
