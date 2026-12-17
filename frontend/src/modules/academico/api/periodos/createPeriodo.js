import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /academico/periodos` — crea un periodo escolar en borrador con 3 lapsos.
 */
export const createPeriodo = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/academico/periodos",
      method: "POST",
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
