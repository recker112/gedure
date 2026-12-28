/**
 * Guías interactivas del portal financiero del representante (`/gedure/mis-finanzas`).
 */
export default [
  {
    key: "mis-finanzas.portal",
    title: "Portal financiero del representante",
    description: "Consulta tus deudas, saldo en monedero y reporta tus pagos en línea.",
    kind: "screen",
    version: 1,
    permission: "mis-finanzas.cuenta.show",
    visible: (user) => Boolean(user?.tiene_finanzas),
    autoStart: { route: "/gedure/mis-finanzas" },
    steps: [
      {
        title: "Resumen de tu cuenta",
        body: "Revisa tu saldo disponible en monedero, lo pendiente por pagar y la tasa oficial del BCV del día.",
        target: "mis-finanzas-resumen",
        placement: "bottom",
        optional: true,
      },
      {
        title: "Reportar un pago",
        body: "Envía la referencia, banco de origen y comprobante opcional para que el sistema o administración verifiquen tu pago.",
        target: "mis-finanzas-reportar",
        placement: "bottom-end",
        permission: "mis-finanzas.pago.create",
        optional: true,
      },
      {
        title: "Deudas, pagos y movimientos",
        body: "Usa las pestañas para pagar deudas con tu monedero, revisar el estado de tus pagos reportados o ver cada recarga.",
        target: "mis-finanzas-tabs",
        placement: "bottom",
        optional: true,
      },
      {
        title: "Confirmación en tiempo real",
        body: "Recibirás un aviso en la campana en cuanto tu pago sea verificado o si requiere alguna observación.",
        target: "panel-notificaciones",
        placement: "bottom-end",
      },
    ],
  },
];
