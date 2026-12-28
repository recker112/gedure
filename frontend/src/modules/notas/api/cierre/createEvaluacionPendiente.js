import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /notas/materias-pendientes/:id/evaluaciones` — registra un momento (1..4)
 * de evaluación de materia pendiente.
 */
export const createEvaluacionPendiente = (builder) =>
  builder.mutation({
    query: ({ materiaPendienteId, body }) => ({
      url: `/notas/materias-pendientes/${materiaPendienteId}/evaluaciones`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error, { seccionId }) =>
      error
        ? []
        : [
            { type: "Sabana", id: Number(seccionId) },
            { type: "Sabana", id: `REV-${seccionId}` },
            { type: "Nota", id: `HISTORIAL-${seccionId}` },
            { type: "Seccion", id: Number(seccionId) },
            { type: "Inscripcion", id: `SECCION_${seccionId}` },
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
