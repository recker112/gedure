import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `DELETE /academico/inscripciones/:id` — elimina una inscripción errónea. */
export const deleteInscripcion = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/academico/inscripciones/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, { id, seccionId }) =>
      error
        ? []
        : [
            { type: "Inscripcion", id: Number(id) },
            ...(seccionId
              ? [
                  { type: "Seccion", id: Number(seccionId) },
                  { type: "Inscripcion", id: `SECCION_${seccionId}` },
                ]
              : []),
            { type: "Seccion", id: "LIST" },
            { type: "Periodo", id: "LIST" },
            { type: "Estudiante", id: "LIST" },
            { type: "MisEstudiantes", id: "LIST" },
            "Nota",
            "Cuaderno",
            "Sabana",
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
