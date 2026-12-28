import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/deudas/{id}/exonerar` — exonera el saldo pendiente de una deuda. */
export const exonerarDeuda = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/finanzas/deudas/${id}/exonerar`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["Deuda", "Morosidad", "MisFinanzas", "Boleta", "MisEstudiantes"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Deuda exonerada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
