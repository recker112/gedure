/** `GET /mis-finanzas/cuentas-bancarias` — cuentas activas, catálogo Sudeban y default de auto-cobro. */
export const getMisCuentasBancarias = (builder) =>
  builder.query({
    query: () => "/mis-finanzas/cuentas-bancarias",
    transformResponse: (res) =>
      res?.data ?? { cuentas: [], bancos_ve: [], auto_aplicar_pagos_verificados: false },
    providesTags: ["CuentaBancaria", "MisPagos"],
  });
