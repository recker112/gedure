import { handleQueryError } from "../../../../store/services/ReduxDefault";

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
      responseHandler: async (response) => {
        if (!response.ok) {
          const text = await response.text();
          try {
            return JSON.parse(text);
          } catch {
            return { msg: "No se pudo descargar la plantilla" };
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
