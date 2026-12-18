import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `GET /documentos/oficiales/:documentoId/descargar` — descarga un `.docx` oficial emitido. */
export const descargarDocumentoOficial = (builder) =>
  builder.mutation({
    query: (documentoId) => ({
      url: `/documentos/oficiales/${documentoId}/descargar`,
      method: "GET",
      responseHandler: async (response) => {
        if (!response.ok) {
          const text = await response.text();
          try {
            return JSON.parse(text);
          } catch {
            return { msg: "No se pudo descargar el documento oficial." };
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
