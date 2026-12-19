/** `GET /finanzas/representantes?q=` — busca representantes para cargos individuales. */
export const getRepresentantesDeuda = (builder) =>
  builder.query({
    query: ({ q }) => ({
      url: "/finanzas/representantes",
      params: { q },
    }),
    transformResponse: (res) => res?.data ?? [],
  });
