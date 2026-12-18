/**
 * `GET /academico/periodos/:periodoOrigenId/transicion?periodo_destino_id=...` —
 * previsualización de promoción, elección de mención y egreso.
 */
export const getTransicionPeriodo = (builder) =>
  builder.query({
    query: ({ periodoOrigenId, periodoDestinoId }) =>
      `/academico/periodos/${periodoOrigenId}/transicion?periodo_destino_id=${encodeURIComponent(periodoDestinoId)}`,
    transformResponse: (res) => res?.data ?? null,
    providesTags: (_result, _error, { periodoOrigenId, periodoDestinoId }) => [
      { type: "Periodo", id: Number(periodoOrigenId) },
      { type: "Periodo", id: Number(periodoDestinoId) },
      { type: "Seccion", id: "LIST" },
    ],
  });
