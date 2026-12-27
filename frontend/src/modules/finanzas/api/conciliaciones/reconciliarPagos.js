import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/conciliaciones/reconciliar` — re-evalúa pagos pendientes/en revisión. */
export const reconciliarPagos = (builder) =>
  builder.mutation({
    query: ({ body = {} } = {}) => ({
      url: "/finanzas/conciliaciones/reconciliar",
      method: "POST",
      body,
    }),
    invalidatesTags: (_res, err) =>
      err ? [] : ["PagoReportado", "MovimientoBancario", "Monedero", "Deuda", "Morosidad", "MisFinanzas", "MisPagos"],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        const conciliados = data?.data?.conciliados ?? 0;
        const ambiguos = data?.data?.ambiguos ?? 0;
        notify.success(`Re-conciliación lista: ${conciliados} conciliado(s), ${ambiguos} en revisión.`);
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
