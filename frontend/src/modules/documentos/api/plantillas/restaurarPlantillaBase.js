import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `DELETE /documentos/plantillas/:plantillaId/archivo` — elimina el `.docx`
 * personalizado y restaura la plantilla base del sistema.
 */
export const restaurarPlantillaBase = (builder) =>
  builder.mutation({
    query: (plantillaId) => ({
      url: `/documentos/plantillas/${plantillaId}/archivo`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error) => (error ? [] : [{ type: "PlantillaDocumento", id: "LIST" }]),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Plantilla base restaurada correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
