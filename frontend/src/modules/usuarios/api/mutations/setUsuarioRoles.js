import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PUT /usuarios/{id}/roles` — reemplaza los roles de una persona.
 */
export const setUsuarioRoles = (builder) =>
  builder.mutation({
    query: ({ id, roles }) => ({
      url: `/usuarios/${id}/roles`,
      method: "PUT",
      body: { roles },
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
