import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/deudas` — crea una deuda individual. */
export const storeDeuda = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/finanzas/deudas",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["Deuda", "Monedero", "Morosidad", "MisFinanzas", "Boleta", "MisEstudiantes"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Deuda creada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
