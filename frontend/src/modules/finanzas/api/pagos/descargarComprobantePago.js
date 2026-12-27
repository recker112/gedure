import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../../store/services/fileResponse";

/** `GET /finanzas/pagos/:id/comprobante` — descarga o abre el comprobante privado. */
export const descargarComprobantePago = (builder) =>
  builder.mutation({
    query: ({ id, download = false }) => ({
      url: `/finanzas/pagos/${id}/comprobante${download ? "?download=1" : ""}`,
      method: "GET",
      responseHandler: createObjectUrlResponseHandler("No se pudo abrir el comprobante."),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
