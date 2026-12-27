/** `GET /finanzas/pagos` — listado paginado de pagos reportados con resumen por estado. */
export const getPagosReportados = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      for (const key of [
        "page",
        "per_page",
        "search",
        "estado",
        "cuenta_bancaria_id",
        "metodo",
        "representante_id",
        "fecha_desde",
        "fecha_hasta",
      ]) {
        const value = params?.[key];
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      }
      const qs = search.toString();
      return qs ? `/finanzas/pagos?${qs}` : "/finanzas/pagos";
    },
    transformResponse: (res) => {
      const items = res?.data ?? [];
      const raw = res?.meta ?? {};
      const total = Number(raw.total ?? items.length);
      const currentPage = Number(raw.current_page ?? 1);
      const perPage = Number(raw.per_page ?? 25);
      const from = raw.from != null ? Number(raw.from) : (items.length > 0 ? (currentPage - 1) * perPage + 1 : 0);
      const to = raw.to != null ? Number(raw.to) : (items.length > 0 ? from + items.length - 1 : 0);
      return {
        items,
        resumen: res?.resumen ?? {},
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
    providesTags: (res) => [...(res?.items ?? []).map(({ id }) => ({ type: "PagoReportado", id })), "PagoReportado"],
  });
