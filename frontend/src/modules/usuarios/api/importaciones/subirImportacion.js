import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /importaciones` — sube el archivo (`multipart/form-data`) y encola la
 * validación en segundo plano (202).
 */
export const subirImportacion = (builder) =>
  builder.mutation({
    query: ({ tipo, archivo }) => {
      const body = new FormData();
      body.append("tipo", tipo);
      body.append("archivo", archivo);
      return {
        url: "/importaciones",
        method: "POST",
        body,
      };
    },
    transformResponse: (response) => response?.data ?? null,
    invalidatesTags: [{ type: "Importacion", id: "LIST" }],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
        notify.success("Archivo recibido. Validando las filas");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
