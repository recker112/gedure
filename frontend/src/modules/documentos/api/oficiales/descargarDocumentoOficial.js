import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../../store/services/fileResponse";

/** `GET /documentos/oficiales/:documentoId/descargar` — descarga un `.docx` oficial emitido. */
export const descargarDocumentoOficial = (builder) =>
  builder.mutation({
    query: (documentoId) => ({
      url: `/documentos/oficiales/${documentoId}/descargar`,
      method: "GET",
      responseHandler: createObjectUrlResponseHandler("No se pudo descargar el documento oficial."),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
