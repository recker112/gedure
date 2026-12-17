import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /academico/planes-estudio` — alta de plan (con plantilla opcional). */
export const createPlan = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/academico/planes-estudio",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : [{ type: "PlanEstudio", id: "LIST" }]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
