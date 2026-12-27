import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/movimientos-bancarios/:id/ignorar` — marca como ignorado con motivo. */
export const ignorarMovimiento = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/finanzas/movimientos-bancarios/${id}/ignorar`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_res, err) => (err ? [] : ["MovimientoBancario", "PagoReportado"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Movimiento bancario marcado como ignorado.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
