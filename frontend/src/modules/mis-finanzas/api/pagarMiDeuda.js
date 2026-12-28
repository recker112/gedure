import { notify } from "../../../components/notify/notify";
import { handleQueryError } from "../../../store/services/ReduxDefault";

/** `POST /mis-finanzas/deudas/{id}/pagar` — paga total o parcialmente una deuda propia con el monedero. */
export const pagarMiDeuda = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/mis-finanzas/deudas/${id}/pagar`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) =>
      error ? [] : ["MisFinanzas", "MisEstudiantes", "Deuda", "Monedero", "Morosidad", "Boleta"],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Pago realizado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
