/** `GET /mis-finanzas/resumen` — saldo del monedero, deuda pendiente/vencida, tasa BCV e hijos. */
export const getMiResumenFinanzas = (builder) =>
  builder.query({
    query: () => "/mis-finanzas/resumen",
    transformResponse: (res) => res?.data ?? null,
    providesTags: ["MisFinanzas", "TasaBcv"],
  });
