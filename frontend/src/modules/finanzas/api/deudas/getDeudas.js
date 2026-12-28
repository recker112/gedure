/** `GET /finanzas/deudas` — listado paginado de deudas con filtros. */
export const getDeudas = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      for (const key of [
        "page",
        "per_page",
        "search",
        "estado",
        "vencidas",
        "tipo",
        "periodo_escolar_id",
        "estudiante_id",
        "representante_id",
        "mes_correspondiente",
        "lote_id",
      ]) {
        const value = params?.[key];
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      }
      const qs = search.toString();
      return qs ? `/finanzas/deudas?${qs}` : "/finanzas/deudas";
    },
    transformResponse: (res) => {
      const items = res?.data ?? [];
      const raw = res?.meta ?? {};
      const total = Number(raw.total ?? items.length);
      const currentPage = Number(raw.current_page ?? 1);
      const perPage = Number(raw.per_page ?? 25);
      const from = total === 0 ? 0 : (currentPage - 1) * perPage + 1;
      const to = total === 0 ? 0 : Math.min(total, from + items.length - 1);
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
    providesTags: (res) => [...(res?.items ?? []).map(({ id }) => ({ type: "Deuda", id })), "Deuda"],
  });
