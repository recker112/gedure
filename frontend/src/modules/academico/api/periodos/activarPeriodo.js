import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /academico/periodos/:id/activar` — pasa un periodo de borrador a activo.
 */
export const activarPeriodo = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/academico/periodos/${id}/activar`,
      method: "POST",
    }),
    invalidatesTags: (_result, error, id) =>
      error
        ? []
        : [
            { type: "Periodo", id },
            { type: "Periodo", id: "LIST" },
            { type: "Seccion", id: "LIST" },
            "Nota",
            "Cuaderno",
            "Sabana",
            "Boleta",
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
