import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PATCH /usuarios/{id}` — actualiza solo los campos enviados.
 * Con `silent: true` delega los avisos y `setError` al coordinador (`useSaveUsuario`).
 */
export const updateUsuario = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/usuarios/${id}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error, { id }) =>
      error
        ? []
        : [
            { type: "Usuario", id: Number(id) },
            { type: "Usuario", id: "LIST" },
            { type: "Actividad", id: Number(id) },
          ],
    onQueryStarted: async ({ setError, silent }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (!silent && data?.msg) notify.success(data.msg);
      } catch (err) {
        if (!silent) handleQueryError(err, dispatch, setError);
      }
    },
  });
