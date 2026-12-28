import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `POST /finanzas/conciliaciones/previsualizar` — previsualización síncrona del archivo. */
export const previsualizarConciliacion = (builder) =>
  builder.mutation({
    query: ({ cuenta_bancaria_id, formato, archivo }) => {
      const body = new FormData();
      body.append("cuenta_bancaria_id", String(cuenta_bancaria_id));
      if (formato) body.append("formato", formato);
      body.append("archivo", archivo);
      return {
        url: "/finanzas/conciliaciones/previsualizar",
        method: "POST",
        body,
      };
    },
    transformResponse: (res) => res?.data ?? null,
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        await queryFulfilled;
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
