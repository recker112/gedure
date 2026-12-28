import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `DELETE /usuarios/{id}` — da de baja la cuenta (soft delete) y revoca sus tokens.
 */
export const bajaUsuario = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/usuarios/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, { id }) =>
      error
        ? []
        : [
            { type: "Usuario", id: Number(id) },
            { type: "Usuario", id: "LIST" },
            { type: "Actividad", id: Number(id) },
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
