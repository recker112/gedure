import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `DELETE /academico/planes-estudio/:id` — elimina un plan sin secciones. */
export const deletePlan = (builder) =>
  builder.mutation({
    query: (id) => ({
      url: `/academico/planes-estudio/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, id) =>
      error
        ? []
        : [
            { type: "PlanEstudio", id },
            { type: "PlanEstudio", id: "LIST" },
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
