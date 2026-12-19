import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../../store/services/fileResponse";

/**
 * `GET /importaciones/plantilla?tipo=&formato=` — descarga la plantilla `.xlsx`
 * o `.csv` llevando el Bearer token.
 */
export const descargarPlantilla = (builder) =>
  builder.mutation({
    query: ({ tipo, formato = "xlsx" }) => ({
      url: "/importaciones/plantilla",
      method: "GET",
      params: { tipo, formato },
      responseHandler: createObjectUrlResponseHandler("No se pudo descargar la plantilla"),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
