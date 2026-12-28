import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/lotes` — encola un lote manual de deudas en background. */
export const storeLoteDeuda = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/finanzas/lotes",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["DeudaLote", "Deuda", "Monedero", "Morosidad", "MisFinanzas", "Boleta", "MisEstudiantes"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Lote de deudas encolado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
