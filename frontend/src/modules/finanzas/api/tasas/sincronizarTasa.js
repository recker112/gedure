import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/tasas/sincronizar` — consulta inmediatamente la tasa oficial del BCV. */
export const sincronizarTasa = (builder) =>
  builder.mutation({
    query: () => ({
      url: "/finanzas/tasas/sincronizar",
      method: "POST",
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["TasaBcv", "Deuda", "Monedero", "MisFinanzas"]),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Tasa del BCV sincronizada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
