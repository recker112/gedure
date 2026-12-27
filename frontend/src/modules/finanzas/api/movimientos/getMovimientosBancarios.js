/** `GET /finanzas/movimientos-bancarios` — listado paginado de movimientos importados. */
export const getMovimientosBancarios = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      for (const key of ["page", "per_page", "cuenta_bancaria_id", "conciliacion_id", "estado", "search", "fecha_desde", "fecha_hasta"]) {
        const value = params?.[key];
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      }
      const qs = search.toString();
      return qs ? `/finanzas/movimientos-bancarios?${qs}` : "/finanzas/movimientos-bancarios";
    },
    transformResponse: (res) => {
      const items = res?.data ?? [];
      const raw = res?.meta ?? {};
      return {
        items,
        meta: {
          current_page: Number(raw.current_page ?? 1),
          last_page: Number(raw.last_page ?? 1),
          per_page: Number(raw.per_page ?? 25),
          total: Number(raw.total ?? items.length),
        },
      };
    },
    providesTags: ["MovimientoBancario"],
  });
