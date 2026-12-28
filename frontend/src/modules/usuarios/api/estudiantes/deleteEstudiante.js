import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `DELETE /estudiantes/{id}` — elimina un alta errónea.
 */
export const deleteEstudiante = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/estudiantes/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, { id }) =>
      error
        ? []
        : [
            { type: "Estudiante", id: Number(id) },
            { type: "Estudiante", id: "LIST" },
            { type: "Usuario", id: "LIST" },
            { type: "MisEstudiantes", id: Number(id) },
            { type: "MisEstudiantes", id: "LIST" },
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
