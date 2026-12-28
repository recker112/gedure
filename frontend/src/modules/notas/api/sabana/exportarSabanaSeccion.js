import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../../store/services/fileResponse";

/**
 * `GET /notas/secciones/:seccionId/sabana/exportar` — descarga la sábana
 * digital en `.xlsx` llevando el Bearer token.
 */
export const exportarSabanaSeccion = (builder) =>
  builder.mutation({
    query: (seccionId) => ({
      url: `/notas/secciones/${seccionId}/sabana/exportar`,
      method: "GET",
      responseHandler: createObjectUrlResponseHandler("No se pudo exportar la sábana."),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
