import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `DELETE /importaciones/{id}` — descarta una importación validada o fallida y
 * elimina el archivo del servidor.
 */
export const descartarImportacion = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/importaciones/${id}`,
      method: "DELETE",
    }),
    transformResponse: (response) => response?.data ?? null,
    invalidatesTags: (_result, _error, id) => [
      { type: "Importacion", id },
      { type: "Importacion", id: "LIST" },
    ],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
        notify.success("Importación descartada");
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
