import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `DELETE /academico/secciones/:id` — elimina una sección sin inscripciones ni asignaciones. */
export const deleteSeccion = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/academico/secciones/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, id) =>
      error
        ? []
        : [
            { type: "Seccion", id: Number(id) },
            { type: "Seccion", id: "LIST" },
            { type: "Periodo", id: "LIST" },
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
