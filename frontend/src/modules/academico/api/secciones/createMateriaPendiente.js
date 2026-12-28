import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /academico/inscripciones/:inscripcionId/materias-pendientes` — registra
 * una materia pendiente en Media Técnica; muestra advertencias si supera 2.
 */
export const createMateriaPendiente = (builder) =>
  builder.mutation({
    query: ({ inscripcionId, seccionId: _seccionId, setError: _setError, ...body }) => ({
      url: `/academico/inscripciones/${inscripcionId}/materias-pendientes`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error, { inscripcionId, seccionId }) =>
      error
        ? []
        : [
            { type: "Inscripcion", id: Number(inscripcionId) },
            ...(seccionId
              ? [
                  { type: "Seccion", id: Number(seccionId) },
                  { type: "Inscripcion", id: `SECCION_${seccionId}` },
                ]
              : []),
          ],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
        for (const warning of data?.advertencias ?? []) {
          notify.warning(warning);
        }
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
