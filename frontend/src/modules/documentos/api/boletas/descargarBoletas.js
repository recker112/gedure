import { handleQueryError } from "../../../../store/services/ReduxDefault";

function makeBlobResponseHandler(fallbackMsg) {
  return async (response) => {
    if (!response.ok) {
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch {
        return { msg: fallbackMsg };
      }
    }
    return response.blob();
  };
}

/** `GET /documentos/boletas/:boletaId/descargar` — descarga o abre inline el PDF de una boleta. */
export const descargarBoletaPdf = (builder) =>
  builder.mutation({
    query: ({ boletaId, inline = false }) => ({
      url: `/documentos/boletas/${boletaId}/descargar${inline ? "?inline=1" : ""}`,
      method: "GET",
      responseHandler: makeBlobResponseHandler("No se pudo descargar la boleta."),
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
      responseHandler: makeBlobResponseHandler("No se pudo descargar el ZIP de boletas."),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
