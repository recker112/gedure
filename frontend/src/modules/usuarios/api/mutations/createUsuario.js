import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /usuarios` — da de alta una cuenta pendiente (201).
 */
export const createUsuario = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/usuarios",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : [{ type: "Usuario", id: "LIST" }]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
