import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /notas/cuaderno/secciones/:seccionId/materias/:materiaId/lapsos/:lapsoId/evaluaciones` —
 * crea una evaluación parcial dentro del cuaderno del lapso.
 */
export const createEvaluacionParcial = (builder) =>
  builder.mutation({
    query: ({ seccionId, materiaId, lapsoId, body }) => ({
      url: `/notas/cuaderno/secciones/${seccionId}/materias/${materiaId}/lapsos/${lapsoId}/evaluaciones`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error, { seccionId, materiaId, lapsoId }) =>
      error
        ? []
        : [
            { type: "Cuaderno", id: `CUADERNO-${seccionId}-${materiaId}-${lapsoId}` },
            { type: "Nota", id: "PANEL" },
            { type: "Nota", id: `PLANILLA-${seccionId}-${materiaId}-${lapsoId}` },
          ],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
