import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `DELETE /academico/periodos/:id` — elimina un periodo en borrador sin secciones.
 */
export const deletePeriodo = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/academico/periodos/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, id) =>
      error
        ? []
        : [
            { type: "Periodo", id },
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
