/** `GET /finanzas/configuracion` — configuración global financiera y de morosidad. */
export const getConfiguracion = (builder) =>
  builder.query({
    query: () => "/finanzas/configuracion",
    transformResponse: (res) => res?.data ?? null,
    providesTags: ["FinanzasConfig"],
  });
