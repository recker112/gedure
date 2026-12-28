import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /academico/periodos/:id/cerrar` — cierra un periodo activo (exige 3 lapsos cerrados).
 */
export const cerrarPeriodo = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/academico/periodos/${id}/cerrar`,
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
