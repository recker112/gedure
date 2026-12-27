import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/monederos/{userId}/ajuste` — crédito o débito manual en el monedero. */
export const ajustarMonedero = (builder) =>
  builder.mutation({
    query: ({ userId, body }) => ({
      url: `/finanzas/monederos/${userId}/ajuste`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["Monedero", "Deuda", "Morosidad", "MisFinanzas", "Boleta"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Ajuste registrado en el monedero.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
