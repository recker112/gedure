import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `GET /notas/secciones/:seccionId/sabana/exportar` — descarga la sábana
 * digital en `.xlsx` llevando el Bearer token.
 */
export const exportarSabanaSeccion = (builder) =>
  builder.mutation({
    query: (seccionId) => ({
      url: `/notas/secciones/${seccionId}/sabana/exportar`,
      method: "GET",
      responseHandler: async (response) => {
        if (!response.ok) {
          const text = await response.text();
          try {
            return JSON.parse(text);
          } catch {
            return { msg: "No se pudo exportar la sábana." };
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
