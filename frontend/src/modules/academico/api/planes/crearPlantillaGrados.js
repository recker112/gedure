import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /academico/planes-estudio/:planId/grados/plantilla` — genera los 6 grados del nivel. */
export const crearPlantillaGrados = (builder) =>
  builder.mutation({
    query: (planId) => ({
      url: `/academico/planes-estudio/${planId}/grados/plantilla`,
      method: "POST",
    }),
    invalidatesTags: (_result, error, planId) =>
      error
        ? []
        : [
            { type: "PlanEstudio", id: planId },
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
