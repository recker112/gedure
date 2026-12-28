import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PUT /finanzas/conceptos/{id}` — edita un concepto de cobro o alterna su estado. */
export const updateConcepto = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/finanzas/conceptos/${id}`,
      method: "PUT",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["ConceptoCobro"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Concepto de cobro actualizado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
