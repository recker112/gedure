import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PUT /finanzas/cuentas-bancarias/:id` — actualiza una cuenta bancaria receptora. */
export const updateCuentaBancaria = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/finanzas/cuentas-bancarias/${id}`,
      method: "PUT",
      body,
    }),
    invalidatesTags: (_res, err) => (err ? [] : ["CuentaBancaria", "MisPagos"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Cuenta bancaria actualizada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
