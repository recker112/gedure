import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /usuarios/{id}/suspender` — suspende la cuenta con motivo opcional y
 * revoca sus sesiones.
 */
export const suspenderUsuario = (builder) =>
  builder.mutation({
    query: ({ id, motivo }) => ({
      url: `/usuarios/${id}/suspender`,
      method: "POST",
      body: motivo ? { motivo } : {},
    }),
    invalidatesTags: (_result, error, { id }) =>
      error
        ? []
        : [
            { type: "Usuario", id: Number(id) },
            { type: "Usuario", id: "LIST" },
            { type: "Actividad", id: Number(id) },
          ],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
