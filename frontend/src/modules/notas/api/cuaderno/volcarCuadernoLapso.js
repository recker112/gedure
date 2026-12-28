import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /notas/cuaderno/secciones/:seccionId/materias/:materiaId/lapsos/:lapsoId/volcar` —
 * calcula y vuelca las definitivas ponderadas del cuaderno a `notas_lapso`.
 */
export const volcarCuadernoLapso = (builder) =>
  builder.mutation({
    query: ({ seccionId, materiaId, lapsoId, tratar_vacias_como_cero = false, inscripcion_ids }) => ({
      url: `/notas/cuaderno/secciones/${seccionId}/materias/${materiaId}/lapsos/${lapsoId}/volcar`,
      method: "POST",
      body: {
        tratar_vacias_como_cero,
        ...(inscripcion_ids?.length ? { inscripcion_ids } : {}),
      },
    }),
    invalidatesTags: (_result, error, { seccionId, materiaId, lapsoId }) =>
      error
        ? []
        : [
            { type: "Cuaderno", id: `CUADERNO-${seccionId}-${materiaId}-${lapsoId}` },
            { type: "Nota", id: "PANEL" },
            { type: "Nota", id: `PLANILLA-${seccionId}-${materiaId}-${lapsoId}` },
            { type: "Nota", id: `HISTORIAL-${seccionId}` },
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
