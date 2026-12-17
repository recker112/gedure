import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PUT /academico/grados/:gradoId/pensum` — sincroniza el pensum del grado. */
export const syncPensum = (builder) =>
  builder.mutation({
    query: ({ gradoId, materias }) => ({
      url: `/academico/grados/${gradoId}/pensum`,
      method: "PUT",
      body: { materias },
    }),
    invalidatesTags: (_result, error, { planId }) =>
      error
        ? []
        : [
            ...(planId ? [{ type: "PlanEstudio", id: planId }] : []),
            { type: "PlanEstudio", id: "LIST" },
            { type: "Materia", id: "LIST" },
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
