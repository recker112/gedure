import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `DELETE /notas/cuaderno/evaluaciones/:id` — elimina una evaluación parcial y sus celdas.
 */
export const deleteEvaluacionParcial = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/notas/cuaderno/evaluaciones/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, { seccionId, materiaId, lapsoId }) =>
      error
        ? []
        : [
            { type: "Cuaderno", id: `CUADERNO-${seccionId}-${materiaId}-${lapsoId}` },
            { type: "Nota", id: "PANEL" },
            { type: "Nota", id: `PLANILLA-${seccionId}-${materiaId}-${lapsoId}` },
          ],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
