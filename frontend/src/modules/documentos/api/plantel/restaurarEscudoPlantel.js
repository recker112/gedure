import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `DELETE /documentos/plantel/escudo` — restaura el escudo institucional base. */
export const restaurarEscudoPlantel = (builder) =>
  builder.mutation({
    query: () => ({
      url: "/documentos/plantel/escudo",
      method: "DELETE",
    }),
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
        notify.success(data?.msg || "Escudo base restaurado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
