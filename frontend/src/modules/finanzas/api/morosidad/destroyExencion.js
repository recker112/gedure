import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `DELETE /finanzas/exenciones/{id}` — revoca una exención de morosidad activa. */
export const destroyExencion = (builder) =>
  builder.mutation({
    query: ({ id }) => ({
      url: `/finanzas/exenciones/${id}`,
      method: "DELETE",
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["Morosidad", "Boleta", "MisEstudiantes", "MisFinanzas"]),
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Exención de morosidad revocada.");
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
