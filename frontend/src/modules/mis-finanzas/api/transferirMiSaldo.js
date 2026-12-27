import { notify } from "../../../components/notify/notify";
import { handleQueryError } from "../../../store/services/ReduxDefault";

/** `POST /mis-finanzas/transferencias` — transfiere saldo propio en USD a otra cuenta. */
export const transferirMiSaldo = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/mis-finanzas/transferencias",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["MisFinanzas", "Monedero"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Transferencia realizada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
