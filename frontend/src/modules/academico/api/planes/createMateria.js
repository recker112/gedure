import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /academico/materias` — alta de materia en el catálogo. */
export const createMateria = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/academico/materias",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : [{ type: "Materia", id: "LIST" }]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
