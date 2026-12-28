import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/lotes/previsualizar` — calcula impacto de un lote manual sin persistir. */
export const previsualizarLoteDeuda = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/finanzas/lotes/previsualizar",
      method: "POST",
      body,
    }),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
