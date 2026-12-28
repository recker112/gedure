import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/conceptos` — crea un concepto de cobro o tarifa. */
export const storeConcepto = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/finanzas/conceptos",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["ConceptoCobro"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Concepto de cobro creado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
