import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/deudas/{id}/abonos` — registra un abono en taquilla o desde monedero. */
export const abonarDeuda = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/finanzas/deudas/${id}/abonos`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["Deuda", "Monedero", "Morosidad", "MisFinanzas", "Boleta", "MisEstudiantes"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Abono registrado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
