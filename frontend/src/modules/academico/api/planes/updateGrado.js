import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PATCH /academico/grados/:id` — edita un grado del plan. */
export const updateGrado = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/academico/grados/${id}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error, { planId }) =>
      error
        ? []
        : [
            ...(planId ? [{ type: "PlanEstudio", id: planId }] : []),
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
