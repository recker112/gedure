import { notify } from "../../../components/notify/notify";
import { handleQueryError } from "../../../store/services/ReduxDefault";

/** `POST /mis-finanzas/pagos/:id/cancelar` — cancela un reporte propio en estado pendiente o en revisión. */
export const cancelarMiPago = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/mis-finanzas/pagos/${id}/cancelar`,
      method: "POST",
    }),
    invalidatesTags: (_res, err) => (err ? [] : ["MisPagos", "PagoReportado"]),
    onQueryStarted: async (_id, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Reporte de pago cancelado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
