import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /documentos/boletas/periodos/:periodoId/lotes` — encola lotes para todo el periodo (202). */
export const encolarLotesPeriodo = (builder) =>
  builder.mutation({
    query: ({ periodoId, lapso_hasta, observacion, publicar_al_terminar }) => ({
      url: `/documentos/boletas/periodos/${periodoId}/lotes`,
      method: "POST",
      body: {
        lapso_hasta,
        observacion: observacion || null,
        publicar_al_terminar: Boolean(publicar_al_terminar),
      },
    }),
    invalidatesTags: (_result, error) => (error ? [] : [{ type: "Boleta", id: "LIST" }]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Lotes del periodo encolados.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
