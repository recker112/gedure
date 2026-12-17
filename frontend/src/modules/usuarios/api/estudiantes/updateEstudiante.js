import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PATCH /estudiantes/{id}` — actualiza solo los campos enviados.
 */
export const updateEstudiante = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/estudiantes/${id}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error, { id }) =>
      error
        ? []
        : [
            { type: "Estudiante", id: Number(id) },
            { type: "Estudiante", id: "LIST" },
            { type: "MisEstudiantes", id: Number(id) },
            { type: "MisEstudiantes", id: "LIST" },
          ],
    onQueryStarted: async ({ setError, silent }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (!silent && data?.msg) notify.success(data.msg);
      } catch (err) {
        if (!silent) handleQueryError(err, dispatch, setError);
      }
    },
  });
