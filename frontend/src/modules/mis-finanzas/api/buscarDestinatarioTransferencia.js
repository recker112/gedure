/** `GET /mis-finanzas/transferencias/destinatario?identificador=` — búsqueda por username exacto. */
export const buscarDestinatarioTransferencia = (builder) =>
  builder.query({
    query: (identificador) => ({
      url: "/mis-finanzas/transferencias/destinatario",
      params: { identificador },
    }),
    transformResponse: (res) => res?.data ?? null,
  });
