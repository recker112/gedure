import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/movimientos-bancarios/:id/restaurar` — restaura a disponible. */
export const restaurarMovimiento = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/finanzas/movimientos-bancarios/${id}/restaurar`,
      method: "POST",
    }),
    invalidatesTags: (_res, err) => (err ? [] : ["MovimientoBancario", "PagoReportado"]),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Movimiento bancario restaurado a disponible.");
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
