import { handleQueryError } from "../../../../store/services/ReduxDefault";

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
      responseHandler: async (response) => {
        if (!response.ok) {
          const text = await response.text();
          try {
            return JSON.parse(text);
          } catch {
            return { msg: "No se pudo exportar el archivo" };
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
