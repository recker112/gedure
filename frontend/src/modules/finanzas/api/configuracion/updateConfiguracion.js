import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/** `PUT /finanzas/configuracion` — actualiza la configuración financiera y de morosidad. */
export const updateConfiguracion = (builder) =>
  builder.mutation({
    query: ({ body }) => ({
      url: "/finanzas/configuracion",
      method: "PUT",
      body,
    }),
    invalidatesTags: (_result, error) => (error ? [] : ["FinanzasConfig", "Morosidad", "MisFinanzas", "Boleta", "MisEstudiantes"]),
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Configuración financiera actualizada.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
