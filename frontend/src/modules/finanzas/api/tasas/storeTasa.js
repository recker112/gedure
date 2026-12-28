import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/tasas` — registra o actualiza manualmente la tasa BCV para una fecha. */
export const storeTasa = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/finanzas/tasas",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["TasaBcv", "Deuda", "Monedero", "MisFinanzas"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Tasa de cambio registrada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
