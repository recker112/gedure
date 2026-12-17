import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PATCH /academico/secciones/:id` — actualiza datos de una sección. */
export const updateSeccion = (builder) =>
  builder.mutation({
    query: ({ id, body }) => ({
      url: `/academico/secciones/${id}`,
      method: "PATCH",
      body,
    }),
    invalidatesTags: (_result, error, { id }) =>
      error
        ? []
        : [
            { type: "Seccion", id: Number(id) },
            { type: "Seccion", id: "LIST" },
            { type: "Estudiante", id: "LIST" },
            { type: "MisEstudiantes", id: "LIST" },
          ],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        if (data?.msg) notify.success(data.msg);
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
