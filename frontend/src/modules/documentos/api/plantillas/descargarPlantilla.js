import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../../store/services/fileResponse";

/**
 * `GET /documentos/plantillas/:plantillaId/descargar` — descarga el archivo
 * `.docx` actual (o la plantilla base con `base: true`).
 */
export const descargarPlantilla = (builder) =>
  builder.mutation({
    query: ({ plantillaId, base = false }) => ({
      url: `/documentos/plantillas/${plantillaId}/descargar${base ? "?base=1" : ""}`,
      method: "GET",
      responseHandler: createObjectUrlResponseHandler("No se pudo descargar la plantilla."),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
