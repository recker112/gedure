import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/cuentas-bancarias` — crea una cuenta bancaria receptora. */
export const storeCuentaBancaria = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/finanzas/cuentas-bancarias",
      method: "POST",
      body,
    }),
    invalidatesTags: (_res, err) => (err ? [] : ["CuentaBancaria", "MisPagos"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Cuenta bancaria registrada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
