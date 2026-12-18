import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PATCH /notas/cuaderno/evaluaciones/:id` — actualiza título, fecha, porcentaje u orden.
 */
export const updateEvaluacionParcial = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/notas/cuaderno/evaluaciones/${id}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error, { seccionId, materiaId, lapsoId }) =>
      error
        ? []
        : [{ type: "Cuaderno", id: `CUADERNO-${seccionId}-${materiaId}-${lapsoId}` }],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
