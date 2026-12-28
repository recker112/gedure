import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { createObjectUrlResponseHandler } from "../../../../store/services/fileResponse";

/**
 * `GET /estudiantes/exportar` — descarga el `.xlsx` de estudiantes filtrados
 * usando `responseHandler: (r) => r.blob()` para llevar el Bearer token.
 */
export const exportarEstudiantes = (builder) =>
  builder.mutation({
    query: (params = {}) => ({
      url: "/estudiantes/exportar",
      method: "GET",
      params,
      responseHandler: createObjectUrlResponseHandler("No se pudo exportar el archivo"),
    }),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
