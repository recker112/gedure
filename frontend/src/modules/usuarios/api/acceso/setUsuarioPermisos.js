import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PUT /usuarios/{id}/permisos` — reemplaza los permisos directos de una persona.
 */
export const setUsuarioPermisos = (builder) =>
  builder.mutation({
    query: ({ id, permissions }) => ({
      url: `/usuarios/${id}/permisos`,
      method: "PUT",
      body: { permissions },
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
