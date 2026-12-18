import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /academico/periodos/:periodoOrigenId/transicion` — ejecuta las decisiones
 * de transición de forma idempotente y devuelve `{processed, skipped, failed, advertencias}`.
 */
export const ejecutarTransicionPeriodo = (builder) =>
  builder.mutation({
    query: ({ periodoOrigenId, periodo_destino_id, decisiones }) => ({
      url: `/academico/periodos/${periodoOrigenId}/transicion`,
      method: "POST",
      body: { periodo_destino_id, decisiones },
    }),
    invalidatesTags: (_result, error, { periodoOrigenId, periodo_destino_id }) =>
      error
        ? []
        : [
            { type: "Periodo", id: Number(periodoOrigenId) },
            { type: "Periodo", id: Number(periodo_destino_id) },
            { type: "Periodo", id: "LIST" },
            { type: "Seccion", id: "LIST" },
            { type: "Estudiante", id: "LIST" },
            { type: "MisEstudiantes", id: "LIST" },
            "Nota",
            "Cuaderno",
            "Sabana",
          ],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        const failed = data?.data?.failed?.length ?? 0;
        const processed = data?.data?.processed?.length ?? 0;
        if (data?.msg) {
          if (failed > 0 && processed > 0) notify.warning(data.msg);
          else if (failed > 0 && processed === 0) notify.error(data.msg);
          else notify.success(data.msg);
        }
        for (const warning of data?.data?.advertencias ?? []) {
          notify.warning(warning);
        }
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
