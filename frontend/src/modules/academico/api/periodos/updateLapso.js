import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `PATCH /academico/lapsos/:id` — edita nombre y fechas de un lapso no cerrado.
 */
export const updateLapso = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/academico/lapsos/${id}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : [{ type: "Periodo", id: "LIST" }]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
