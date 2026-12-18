import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PUT /notas/inscripciones/:inscripcionId/materias/:materiaId/revision` —
 * registra o actualiza la 1.ª o 2.ª forma de revisión (Media Técnica).
 */
export const saveRevisionFinal = (builder) =>
  builder.mutation({
    query: ({ inscripcionId, materiaId, body }) => ({
      url: `/notas/inscripciones/${inscripcionId}/materias/${materiaId}/revision`,
      method: "PUT",
      body,
    }),
    invalidatesTags: (_result, error, { seccionId }) =>
      error
        ? []
        : [
            { type: "Sabana", id: Number(seccionId) },
            { type: "Sabana", id: `REV-${seccionId}` },
            { type: "Nota", id: `HISTORIAL-${seccionId}` },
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
