import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /academico/secciones` — crea una sección escolar. */
export const createSeccion = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/academico/secciones",
      method: "POST",
      body,
    }),
    invalidatesTags: (_result, error) =>
      error
        ? []
        : [
            { type: "Seccion", id: "LIST" },
            { type: "Periodo", id: "LIST" },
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
