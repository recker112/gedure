import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/monederos/transferir` — transfiere saldo en USD entre dos cuentas. */
export const transferirMonedero = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/finanzas/monederos/transferir",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["Monedero", "MisFinanzas"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Transferencia realizada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
