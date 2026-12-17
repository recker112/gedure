import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../ReduxDefault";

/**
 * `POST /auth/activacion/{token}` `{ password, password_confirmation }` —
 * activa la cuenta sin abrir sesión; tras activar la persona entra por `/auth`.
 */
export const activarCuenta = (builder) =>
  builder.mutation({
    query: ({ token, body }) => ({
      url: `/auth/activacion/${encodeURIComponent(token)}`,
      method: "POST",
      body,
    }),
    onQueryStarted: async ({ setError, callback }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
        callback?.();
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
