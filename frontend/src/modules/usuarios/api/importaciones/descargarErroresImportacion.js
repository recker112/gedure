import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../../store/services/fileResponse";

/**
 * `GET /importaciones/{id}/errores` — descarga el `.csv` con las filas `error`
 * y `fallida` para corregirlas y volver a subir el archivo.
 */
export const descargarErroresImportacion = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/importaciones/${id}/errores`,
      method: "GET",
      responseHandler: createObjectUrlResponseHandler("No se pudo descargar el archivo de errores"),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
