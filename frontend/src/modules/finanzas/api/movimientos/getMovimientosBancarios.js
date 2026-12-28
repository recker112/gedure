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
      const currentPage = Number(raw.current_page ?? 1);
      const perPage = Number(raw.per_page ?? 25);
      const total = Number(raw.total ?? items.length);
      const from = raw.from != null ? Number(raw.from) : (items.length > 0 ? (currentPage - 1) * perPage + 1 : 0);
      const to = raw.to != null ? Number(raw.to) : (items.length > 0 ? from + items.length - 1 : 0);
      return {
        items,
        meta: {
          current_page: currentPage,
          last_page: Number(raw.last_page ?? 1),
          per_page: perPage,
          total,
          from,
          to,
        },
      };
    },
    providesTags: ["MovimientoBancario"],
  });
