import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PATCH /estudiantes/{id}/representantes/{userId}` — edita parentesco o principal.
 */
export const updateVinculo = (builder) =>
  builder.mutation({
    query: ({ estudianteId, userId, body }) => ({
      url: `/estudiantes/${estudianteId}/representantes/${userId}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error, { estudianteId, userId }) =>
      error
        ? []
        : [
            { type: "Estudiante", id: Number(estudianteId) },
            { type: "Estudiante", id: "LIST" },
            { type: "Usuario", id: Number(userId) },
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
