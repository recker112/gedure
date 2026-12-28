import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PATCH /notas/lapso/:id/corregir` — corrige una nota existente post-cierre
 * registrando motivo obligatorio en el historial.
 */
export const corregirNotaLapso = (builder) =>
  builder.mutation({
    query: ({ id, nota_numerica, nota_literal, descripcion, motivo }) => ({
      url: `/notas/lapso/${id}/corregir`,
      method: "PATCH",
      body: {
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
            ...(seccionId && materiaId && lapsoId
              ? [{ type: "Nota", id: `PLANILLA-${seccionId}-${materiaId}-${lapsoId}` }]
              : []),
            ...(seccionId
              ? [
                  { type: "Nota", id: `HISTORIAL-${seccionId}` },
                  { type: "Sabana", id: Number(seccionId) },
                  { type: "Boleta", id: Number(seccionId) },
                ]
              : [{ type: "Boleta", id: "LIST" }]),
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
