import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `DELETE /estudiantes/{id}/representantes/{userId}` — desvincula un representante.
 */
export const desvincularRepresentante = (builder) =>
  builder.mutation({
    query: ({ estudianteId, userId }) => ({
      url: `/estudiantes/${estudianteId}/representantes/${userId}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, { estudianteId, userId }) =>
      error
        ? []
        : [
            { type: "Estudiante", id: Number(estudianteId) },
            { type: "Estudiante", id: "LIST" },
            { type: "Usuario", id: Number(userId) },
            { type: "Usuario", id: "LIST" },
            { type: "Actividad", id: Number(userId) },
            { type: "MisEstudiantes", id: Number(estudianteId) },
            { type: "MisEstudiantes", id: "LIST" },
            "MisFinanzas",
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
