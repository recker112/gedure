import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PUT /academico/secciones/:id/asignaciones` — sincroniza los profesores asignados por materia. */
export const syncAsignaciones = (builder) =>
  builder.mutation({
    query: ({ seccionId, asignaciones }) => ({
      url: `/academico/secciones/${seccionId}/asignaciones`,
      method: "PUT",
      body: { asignaciones },
    }),
    invalidatesTags: (_result, error, { seccionId }) =>
      error
        ? []
        : [
            { type: "Seccion", id: Number(seccionId) },
            { type: "Seccion", id: "LIST" },
            "Nota",
            { type: "Sabana", id: Number(seccionId) },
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
