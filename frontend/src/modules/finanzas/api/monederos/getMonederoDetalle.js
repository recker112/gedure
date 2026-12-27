/** `GET /finanzas/monederos/{userId}` — detalle de cuenta y libro mayor paginado. */
export const getMonederoDetalle = (builder) =>
  builder.query({
    query: (arg) => {
      const userId = typeof arg === "object" ? arg.userId : arg;
      const params = typeof arg === "object" ? arg : {};
      const search = new URLSearchParams();
      for (const key of ["page", "per_page", "tipo", "direccion"]) {
        const value = params?.[key];
        if (value !== undefined && value !== null && value !== "") {
          search.set(key, String(value));
        }
      }
      const qs = search.toString();
      return qs ? `/finanzas/monederos/${userId}?${qs}` : `/finanzas/monederos/${userId}`;
    },
    transformResponse: (res) => {
      const movimientos = res?.data?.movimientos ?? [];
      const raw = res?.meta ?? {};
      const total = Number(raw.total ?? movimientos.length);
      const currentPage = Number(raw.current_page ?? 1);
      const perPage = Number(raw.per_page ?? 25);
      const from = total === 0 ? 0 : (currentPage - 1) * perPage + 1;
      const to = total === 0 ? 0 : Math.min(total, from + movimientos.length - 1);
      return {
        cuenta: res?.data?.cuenta ?? null,
        tasa_vigente: res?.data?.tasa_vigente ?? null,
        movimientos,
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
    providesTags: (_res, _err, arg) => [{ type: "Monedero", id: arg?.userId ?? arg }, "Monedero"],
  });
