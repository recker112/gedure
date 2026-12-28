import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /notas/secciones/:seccionId/materias/:materiaId/lapsos/:lapsoId/corregir` —
 * registra o corrige una nota post-cierre cuando el estudiante aún no tenía registro.
 */
export const corregirNotaEnPlanilla = (builder) =>
  builder.mutation({
    query: ({ seccionId, materiaId, lapsoId, inscripcion_id, nota_numerica, nota_literal, descripcion, motivo }) => ({
      url: `/notas/secciones/${seccionId}/materias/${materiaId}/lapsos/${lapsoId}/corregir`,
      method: "POST",
      body: {
        inscripcion_id,
        ...(nota_numerica !== undefined ? { nota_numerica } : {}),
        ...(nota_literal !== undefined ? { nota_literal } : {}),
        ...(descripcion !== undefined ? { descripcion } : {}),
        motivo,
      },
    }),
    invalidatesTags: (_result, error, { seccionId, materiaId, lapsoId }) =>
      error
        ? []
        : [
            { type: "Nota", id: "PANEL" },
            { type: "Nota", id: `PLANILLA-${seccionId}-${materiaId}-${lapsoId}` },
            { type: "Nota", id: `HISTORIAL-${seccionId}` },
            { type: "Sabana", id: Number(seccionId) },
            { type: "Boleta", id: Number(seccionId) },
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
