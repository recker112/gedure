/** `GET /finanzas/resumen` — indicadores consolidados de cartera y tasa BCV vigente. */
export const getResumenFinanzas = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      if (params?.periodo_escolar_id) {
        search.set("periodo_escolar_id", String(params.periodo_escolar_id));
      }
      const qs = search.toString();
      return qs ? `/finanzas/resumen?${qs}` : "/finanzas/resumen";
    },
    transformResponse: (res) => res?.data ?? null,
    providesTags: ["Deuda", "TasaBcv"],
  });
