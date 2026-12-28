import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PATCH /academico/materias-pendientes/:id` — resuelve o actualiza una materia pendiente. */
export const updateMateriaPendiente = (builder) =>
  builder.mutation({
    query: ({ id, seccionId: _seccionId, inscripcionId: _inscripcionId, ...body }) => ({
      url: `/academico/materias-pendientes/${id}`,
      method: "PATCH",
      body,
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
