import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `GET /documentos/plantillas/:plantillaId/descargar` — descarga el archivo
 * `.docx` actual (o la plantilla base con `base: true`).
 */
export const descargarPlantilla = (builder) =>
  builder.mutation({
    query: ({ plantillaId, base = false }) => ({
      url: `/documentos/plantillas/${plantillaId}/descargar${base ? "?base=1" : ""}`,
      method: "GET",
      responseHandler: async (response) => {
        if (!response.ok) {
          const text = await response.text();
          try {
            return JSON.parse(text);
          } catch {
            return { msg: "No se pudo descargar la plantilla." };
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
