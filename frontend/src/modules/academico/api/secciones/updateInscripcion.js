import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PATCH /academico/inscripciones/:id` — cambia de sección, estado, número de lista u observaciones. */
export const updateInscripcion = (builder) =>
  builder.mutation({
    query: ({ id, seccionId: _seccionId, ...body }) => ({
      url: `/academico/inscripciones/${id}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error, { id, seccionId, seccion_id }) =>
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
            ...(seccion_id
              ? [
                  { type: "Seccion", id: Number(seccion_id) },
                  { type: "Inscripcion", id: `SECCION_${seccion_id}` },
                ]
              : []),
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
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
