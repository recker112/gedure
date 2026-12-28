/** `GET /finanzas/conceptos` — listado de conceptos de cobro y tarifas. */
export const getConceptos = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      for (const key of ["tipo", "activo", "nivel", "search"]) {
        const value = params?.[key];
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      }
      const qs = search.toString();
      return qs ? `/finanzas/conceptos?${qs}` : "/finanzas/conceptos";
    },
    transformResponse: (res) => res?.data ?? [],
    providesTags: ["ConceptoCobro"],
  });
