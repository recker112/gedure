import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PUT /notas/secciones/:seccionId/final-primaria` — confirma en lote el literal
 * final anual y la apreciación descriptiva de Primaria.
 */
export const saveFinalPrimaria = (builder) =>
  builder.mutation({
    query: ({ seccionId, calificaciones }) => ({
      url: `/notas/secciones/${seccionId}/final-primaria`,
      method: "PUT",
      body: { calificaciones },
    }),
    invalidatesTags: (_result, error, { seccionId }) =>
      error
        ? []
        : [
            { type: "Sabana", id: Number(seccionId) },
            { type: "Sabana", id: `PRIM-${seccionId}` },
            { type: "Nota", id: `HISTORIAL-${seccionId}` },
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
