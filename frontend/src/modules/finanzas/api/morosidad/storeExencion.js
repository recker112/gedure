import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/exenciones` — otorga una exención temporal de morosidad. */
export const storeExencion = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/finanzas/exenciones",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["Morosidad", "Boleta", "MisEstudiantes", "MisFinanzas"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Exención de morosidad otorgada.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
