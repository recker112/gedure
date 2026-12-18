import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /documentos/plantel/escudo` — sube un escudo personalizado (multipart). */
export const subirEscudoPlantel = (builder) =>
  builder.mutation({
    query: ({ archivo }) => {
      const body = new FormData();
      body.append("escudo", archivo);
      return {
        url: "/documentos/plantel/escudo",
        method: "POST",
        body,
      };
    },
    invalidatesTags: (_result, error) =>
      error
        ? []
        : [
            { type: "Plantel", id: "CONFIG" },
            { type: "Plantel", id: "ESCUDO" },
          ],
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Escudo del plantel actualizado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
