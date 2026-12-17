import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /usuarios/{id}/restaurar` — restaura una cuenta dada de baja.
 */
export const restaurarUsuario = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/usuarios/${id}/restaurar`,
      method: "POST",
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
