import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /usuarios/{id}/activacion` — rota y reenvía el enlace de activación.
 */
export const reenviarActivacion = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/usuarios/${id}/activacion`,
      method: "POST",
    }),
    invalidatesTags: (_result, error, { id }) =>
      error
        ? []
        : [
            { type: "Usuario", id: Number(id) },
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
