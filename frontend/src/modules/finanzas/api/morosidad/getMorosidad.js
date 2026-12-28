/** `GET /finanzas/morosidad` — listado paginado de estudiantes con deudas vencidas y política. */
export const getMorosidad = (builder) =>
  builder.query({
    query: (params = {}) => {
      const search = new URLSearchParams();
      for (const key of ["page", "per_page", "search", "estado"]) {
        const value = params?.[key];
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      }
      const qs = search.toString();
      return qs ? `/finanzas/morosidad?${qs}` : "/finanzas/morosidad";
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
        politica: res?.politica ?? null,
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
    providesTags: ["Morosidad"],
  });
