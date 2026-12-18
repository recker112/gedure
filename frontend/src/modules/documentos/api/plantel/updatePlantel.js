import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PUT /documentos/plantel` — actualiza datos institucionales y autoridades. */
export const updatePlantel = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/documentos/plantel",
      method: "PUT",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : [{ type: "Plantel", id: "CONFIG" }]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Datos del plantel actualizados correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
