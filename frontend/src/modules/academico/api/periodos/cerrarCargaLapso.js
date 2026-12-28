import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /academico/lapsos/:id/cerrar-carga` — cierra temporalmente la carga de notas del lapso activo.
 */
export const cerrarCargaLapso = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/academico/lapsos/${id}/cerrar-carga`,
      method: "POST",
    }),
    invalidatesTags: (_result, error) =>
      error ? [] : [{ type: "Periodo", id: "LIST" }, "Nota", "Cuaderno", "Sabana", "Boleta"],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
