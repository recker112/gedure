import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /academico/periodos/:periodoDestinoId/copiar-secciones` — copia las
 * secciones activas de otro periodo escolar de forma idempotente.
 */
export const copiarSeccionesPeriodo = (builder) =>
  builder.mutation({
    query: ({ periodoDestinoId, periodo_origen_id, incluir_docente_guia = true, incluir_asignaciones = true }) => ({
      url: `/academico/periodos/${periodoDestinoId}/copiar-secciones`,
      method: "POST",
      body: { periodo_origen_id, incluir_docente_guia, incluir_asignaciones },
    }),
    invalidatesTags: (_result, error, { periodoDestinoId }) =>
      error
        ? []
        : [
            { type: "Seccion", id: "LIST" },
            { type: "Periodo", id: "LIST" },
            { type: "Periodo", id: Number(periodoDestinoId) },
          ],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) {
          const created = data?.data?.created ?? 0;
          if (created > 0) notify.success(data.msg);
          else notify.info(data.msg);
        }
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
