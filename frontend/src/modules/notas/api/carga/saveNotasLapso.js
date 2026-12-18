import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PUT /notas/secciones/:seccionId/materias/:materiaId/lapsos/:lapsoId` —
 * guarda en lote las notas definitivas del lapso.
 */
export const saveNotasLapso = (builder) =>
  builder.mutation({
    query: ({ seccionId, materiaId, lapsoId, notas }) => ({
      url: `/notas/secciones/${seccionId}/materias/${materiaId}/lapsos/${lapsoId}`,
      method: "PUT",
      body: { notas },
    }),
    invalidatesTags: (_result, error, { seccionId, materiaId, lapsoId }) =>
      error
        ? []
        : [
            { type: "Nota", id: "PANEL" },
            { type: "Nota", id: `PLANILLA-${seccionId}-${materiaId}-${lapsoId}` },
            { type: "Nota", id: `HISTORIAL-${seccionId}` },
            { type: "Cuaderno", id: `CUADERNO-${seccionId}-${materiaId}-${lapsoId}` },
            { type: "Sabana", id: Number(seccionId) },
            { type: "Boleta", id: Number(seccionId) },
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
