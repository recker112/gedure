import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /academico/planes-estudio/:planId/grados` — añade un grado al plan. */
export const createGrado = (builder) =>
  builder.mutation({
    query: ({ planId, body }) => ({
      url: `/academico/planes-estudio/${planId}/grados`,
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error, { planId }) =>
      error
        ? []
        : [
            { type: "PlanEstudio", id: planId },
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
