import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `DELETE /academico/grados/:id` — elimina un grado sin secciones ni historial. */
export const deleteGrado = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/academico/grados/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error, { planId }) =>
      error
        ? []
        : [
            ...(planId ? [{ type: "PlanEstudio", id: planId }] : []),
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
