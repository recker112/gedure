import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/pagos/:id/rechazar` — rechaza un pago reportado con motivo obligatorio. */
export const rechazarPago = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/finanzas/pagos/${id}/rechazar`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_res, err, { id }) => (err ? [] : [{ type: "PagoReportado", id }, "PagoReportado", "MisPagos"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Pago rechazado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
