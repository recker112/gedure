/**
 * Guías interactivas del módulo Finanzas (`/gedure/finanzas`).
 */
export default [
  {
    key: "finanzas.gestion",
    title: "Gestión financiera",
    description: "Supervisa cartera, deudas, lotes masivos, monederos y conciliación bancaria.",
    kind: "screen",
    version: 1,
    permission: "finanzas.deuda.show",
    autoStart: { route: "/gedure/finanzas" },
    steps: [
      {
        title: "Resumen de cartera",
        body: "Consulta de un vistazo los totales facturados, cobrados, pendientes y la tasa oficial del BCV vigente.",
        target: "finanzas-resumen",
        placement: "bottom",
        optional: true,
      },
      {
        title: "Deudas y lotes masivos",
        body: "Alterna entre el listado individual o agrupado por estudiante y el seguimiento de lotes masivos emitidos en cola.",
        target: "finanzas-tabs",
        placement: "bottom",
        optional: true,
      },
      {
        title: "Abonos y ajustes exactos",
        body: "Registra abonos de taquilla o monedero, exonera o anula deudas conservando siempre el historial y el respaldo en moneda original.",
        target: null,
      },
      {
        title: "Pagos, monederos y configuración",
        body: "Abre el menú lateral para acceder a pagos y conciliación bancaria, monederos, morosidad y configuración/BCV.",
        target: { desktop: "panel-menu", mobile: "panel-menu-mobile" },
        placement: "bottom-start",
      },
    ],
  },
];
