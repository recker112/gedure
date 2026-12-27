import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/pagos/:id/aprobar` — aprueba manualmente un pago reportado. */
export const aprobarPago = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/finanzas/pagos/${id}/aprobar`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_res, err, { id }) =>
      err ? [] : [{ type: "PagoReportado", id }, "PagoReportado", "MovimientoBancario", "Monedero", "Deuda", "Morosidad", "MisFinanzas", "MisPagos"],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Pago aprobado y acreditado al monedero correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
