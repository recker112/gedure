import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/deudas/{id}/anular` — anula una deuda (reversa monedero automáticamente). */
export const anularDeuda = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/finanzas/deudas/${id}/anular`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["Deuda", "Monedero", "Morosidad", "MisFinanzas", "Boleta", "MisEstudiantes"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Deuda anulada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
