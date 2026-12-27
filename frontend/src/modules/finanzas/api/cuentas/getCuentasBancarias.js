/** `GET /finanzas/cuentas-bancarias` — listado de cuentas bancarias receptoras. */
export const getCuentasBancarias = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      for (const key of ["activa", "search"]) {
        const value = params?.[key];
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      }
      const qs = search.toString();
      return qs ? `/finanzas/cuentas-bancarias?${qs}` : "/finanzas/cuentas-bancarias";
    },
    transformResponse: (res) => res?.data ?? [],
    providesTags: ["CuentaBancaria"],
  });
