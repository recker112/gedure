import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../../store/services/fileResponse";

/** `GET /documentos/boletas/:boletaId/descargar` — descarga o abre inline el PDF de una boleta. */
export const descargarBoletaPdf = (builder) =>
  builder.mutation({
    query: ({ boletaId, inline = false }) => ({
      url: `/documentos/boletas/${boletaId}/descargar${inline ? "?inline=1" : ""}`,
      method: "GET",
      responseHandler: createObjectUrlResponseHandler("No se pudo descargar la boleta."),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });

/** `GET /documentos/boletas/secciones/:seccionId/zip` — empaqueta y descarga el ZIP de la sección. */
export const descargarBoletasZip = (builder) =>
  builder.mutation({
    query: (seccionId) => ({
      url: `/documentos/boletas/secciones/${seccionId}/zip`,
      method: "GET",
      responseHandler: createObjectUrlResponseHandler("No se pudo descargar el ZIP de boletas."),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
