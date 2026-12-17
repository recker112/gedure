import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `DELETE /academico/materias-pendientes/:id` — elimina una materia pendiente registrada por error. */
export const deleteMateriaPendiente = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/academico/materias-pendientes/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, { inscripcionId, seccionId }) =>
      error
        ? []
        : [
            ...(inscripcionId ? [{ type: "Inscripcion", id: Number(inscripcionId) }] : []),
            ...(seccionId
              ? [
                  { type: "Seccion", id: Number(seccionId) },
                  { type: "Inscripcion", id: `SECCION_${seccionId}` },
                ]
              : []),
          ],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
