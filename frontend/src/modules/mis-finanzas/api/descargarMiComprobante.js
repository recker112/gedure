import { handleQueryError } from "../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../store/services/fileResponse";

/** `GET /mis-finanzas/pagos/:id/comprobante` — abre o descarga el comprobante privado del representante. */
export const descargarMiComprobante = (builder) =>
  builder.mutation({
    query: ({ id, download = false }) => ({
      url: `/mis-finanzas/pagos/${id}/comprobante${download ? "?download=1" : ""}`,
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
