import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PUT /notas/cuaderno/evaluaciones/:id/calificaciones` — guarda en lote las
 * notas parciales de una evaluación (`nota_numerica = null` limpia la celda).
 */
export const saveCalificacionesParciales = (builder) =>
  builder.mutation({
    query: ({ evaluacionId, calificaciones }) => ({
      url: `/notas/cuaderno/evaluaciones/${evaluacionId}/calificaciones`,
      method: "PUT",
      body: { calificaciones },
    }),
    invalidatesTags: (_result, error, { seccionId, materiaId, lapsoId }) =>
      error
        ? []
        : [{ type: "Cuaderno", id: `CUADERNO-${seccionId}-${materiaId}-${lapsoId}` }],
    onQueryStarted: async ({ silent }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (!silent && data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
