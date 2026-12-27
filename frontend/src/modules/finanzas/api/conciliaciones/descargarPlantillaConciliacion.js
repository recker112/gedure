import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../../store/services/fileResponse";

/** `GET /finanzas/conciliaciones/plantilla` — descarga plantilla genérica (.xlsx/.csv). */
export const descargarPlantillaConciliacion = (builder) =>
  builder.mutation({
    query: (formato = "xlsx") => ({
      url: `/finanzas/conciliaciones/plantilla?formato=${formato}`,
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
