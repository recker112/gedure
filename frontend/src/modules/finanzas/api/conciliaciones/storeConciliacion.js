import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/conciliaciones` — guarda y encola la conciliación bancaria. */
export const storeConciliacion = (builder) =>
  builder.mutation({
    query: ({ cuenta_bancaria_id, formato, archivo }) => {
      const body = new FormData();
      body.append("cuenta_bancaria_id", String(cuenta_bancaria_id));
      if (formato) body.append("formato", formato);
      body.append("archivo", archivo);
      return {
        url: "/finanzas/conciliaciones",
        method: "POST",
        body,
      };
    },
    invalidatesTags: (_res, err) =>
      err ? [] : ["ConciliacionBancaria", "MovimientoBancario", "PagoReportado", "Monedero", "Deuda", "Morosidad", "MisFinanzas", "MisPagos"],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Conciliación bancaria encolada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
