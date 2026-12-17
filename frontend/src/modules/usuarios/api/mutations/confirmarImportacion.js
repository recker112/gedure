import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /importaciones/{id}/confirmar` — encola la aplicación de filas válidas
 * con las opciones `actualizar_existentes` y `enviar_activacion` (202).
 */
export const confirmarImportacion = (builder) =>
  builder.mutation({
    query: ({ id, actualizar_existentes = false, enviar_activacion = false }) => ({
      url: `/importaciones/${id}/confirmar`,
      method: "POST",
      body: { actualizar_existentes, enviar_activacion },
    }),
    transformResponse: (response) => response?.data ?? null,
    invalidatesTags: (_result, _error, { id }) => [
      { type: "Importacion", id },
      { type: "Importacion", id: `FILAS-${id}` },
      { type: "Importacion", id: "LIST" },
    ],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
        notify.success("Importación confirmada. Aplicando los cambios");
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
