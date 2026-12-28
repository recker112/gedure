import { notify } from "../../../components/notify/notify";
import { handleQueryError } from "../../../store/services/ReduxDefault";

/** `POST /mis-finanzas/pagos` — reporta un pago con comprobante opcional (`multipart/form-data`). */
export const reportarMiPago = (builder) =>
  builder.mutation({
    query: ({
      cuenta_bancaria_id,
      metodo,
      banco_origen_codigo,
      referencia,
      monto_ves,
      fecha_pago,
      telefono_origen,
      cedula_titular_origen,
      observacion_representante,
      auto_aplicar_deudas,
      comprobante,
    }) => {
      const body = new FormData();
      body.append("cuenta_bancaria_id", String(cuenta_bancaria_id));
      body.append("metodo", metodo);
      body.append("referencia", referencia);
      body.append("monto_ves", monto_ves);
      body.append("fecha_pago", fecha_pago);
      body.append("auto_aplicar_deudas", auto_aplicar_deudas ? "1" : "0");

      if (banco_origen_codigo) body.append("banco_origen_codigo", banco_origen_codigo);
      if (telefono_origen) body.append("telefono_origen", telefono_origen);
      if (cedula_titular_origen) body.append("cedula_titular_origen", cedula_titular_origen);
      if (observacion_representante) body.append("observacion_representante", observacion_representante);
      if (comprobante) body.append("comprobante", comprobante);

      return {
        url: "/mis-finanzas/pagos",
        method: "POST",
        body,
      };
    },
    invalidatesTags: (_res, err) =>
      err ? [] : ["MisPagos", "MisFinanzas", "PagoReportado", "Deuda", "Monedero", "Morosidad", "Boleta"],
    onQueryStarted: async ({ setError }, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        notify.success(data?.msg || "Pago reportado correctamente.");
      } catch (err) {
        handleQueryError(err, dispatch, setError);
      }
    },
  });
