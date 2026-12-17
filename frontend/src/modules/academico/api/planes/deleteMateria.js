import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `DELETE /academico/materias/:id` — elimina una materia sin uso. */
export const deleteMateria = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/academico/materias/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, id) =>
      error
        ? []
        : [
            { type: "Materia", id },
            { type: "Materia", id: "LIST" },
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
