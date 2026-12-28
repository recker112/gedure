import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /academico/secciones/:seccionId/inscripciones` — inscribe uno o varios
 * estudiantes en bloque. Devuelve `{created, failed}`.
 */
export const createInscripciones = (builder) =>
  builder.mutation({
    query: ({ seccionId, estudiante_ids, fecha_inscripcion }) => ({
      url: `/academico/secciones/${seccionId}/inscripciones`,
      method: "POST",
      body: {
        estudiante_ids,
        ...(fecha_inscripcion ? { fecha_inscripcion } : {}),
      },
    }),
    invalidatesTags: (_result, error, { seccionId }) =>
      error
        ? []
        : [
            { type: "Seccion", id: Number(seccionId) },
            { type: "Seccion", id: "LIST" },
            { type: "Inscripcion", id: `SECCION_${seccionId}` },
            { type: "Periodo", id: "LIST" },
            { type: "Estudiante", id: "LIST" },
            { type: "MisEstudiantes", id: "LIST" },
            "Nota",
            "Cuaderno",
            { type: "Sabana", id: Number(seccionId) },
          ],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        const created = data?.data?.created?.length ?? 0;
        const failed = data?.data?.failed?.length ?? 0;
        if (data?.msg) {
          if (failed > 0 && created > 0) notify.warning(data.msg);
          else if (failed > 0 && created === 0) notify.error(data.msg);
          else notify.success(data.msg);
        }
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
