import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PATCH /academico/materias/:id` — edición de materia. */
export const updateMateria = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/academico/materias/${id}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error, { id }) =>
      error
        ? []
        : [
            { type: "Materia", id },
            { type: "Materia", id: "LIST" },
            { type: "PlanEstudio", id: "LIST" },
          ],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
