import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PATCH /academico/planes-estudio/:id` — edición de nombre, código o estado. */
export const updatePlan = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/academico/planes-estudio/${id}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error, { id }) =>
      error
        ? []
        : [
            { type: "PlanEstudio", id },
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
