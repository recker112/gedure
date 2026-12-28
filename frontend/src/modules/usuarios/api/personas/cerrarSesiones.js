import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `DELETE /usuarios/{id}/sesiones` — revoca todos los tokens activos de la persona.
 */
export const cerrarSesiones = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/usuarios/${id}/sesiones`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, { id }) =>
      error ? [] : [{ type: "Actividad", id: Number(id) }],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
