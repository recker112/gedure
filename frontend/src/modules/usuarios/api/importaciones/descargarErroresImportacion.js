import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `GET /importaciones/{id}/errores` — descarga el `.csv` con las filas `error`
 * y `fallida` para corregirlas y volver a subir el archivo.
 */
export const descargarErroresImportacion = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/importaciones/${id}/errores`,
      method: "GET",
      responseHandler: async (response) => {
        if (!response.ok) {
          const text = await response.text();
          try {
            return JSON.parse(text);
          } catch {
            return { msg: "No se pudo descargar el archivo de errores" };
          }
        }
        return response.blob();
      },
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
