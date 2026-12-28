import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /documentos/plantillas/:plantillaId/archivo` — sube un archivo `.docx`
 * oficial del MPPE (`multipart/form-data`).
 */
export const subirPlantillaArchivo = (builder) =>
  builder.mutation({
    query: ({ plantillaId, archivo }) => {
      const body = new FormData();
      body.append("archivo", archivo);
      return {
        url: `/documentos/plantillas/${plantillaId}/archivo`,
        method: "POST",
        body,
      };
    },
    invalidatesTags: (_result, error) => (error ? [] : [{ type: "PlantillaDocumento", id: "LIST" }]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Plantilla actualizada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
