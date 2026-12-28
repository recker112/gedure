/**
 * Guías interactivas del módulo Preselección (`/gedure/preseleccion`).
 */
export default [
  {
    key: "preseleccion.gestion",
    title: "Gestión de preselección",
    description: "Revisa postulaciones, programa entrevistas, acepta ingresos y administra convocatorias.",
    kind: "screen",
    version: 1,
    permission: [
      "preseleccion.solicitud.show",
      "preseleccion.convocatoria.show",
    ],
    autoStart: { route: "/gedure/preseleccion" },
    steps: [
      {
        title: "Resumen por estado",
        body: "Usa estos chips para ver cuántas solicitudes hay en cada etapa y filtrar la bandeja con un clic.",
        target: "preseleccion-resumen",
        placement: "bottom-start",
        optional: true,
      },
      {
        title: "Filtros y exportación",
        body: "Busca por código, aspirante o representante, filtra por convocatoria y exporta los resultados a Excel.",
        target: "preseleccion-filtros",
        placement: "bottom",
        optional: true,
      },
      {
        title: "Revisión y aceptación",
        body: "Abre cualquier fila para verificar coincidencias de cuentas existentes, citar a entrevista o aceptar el ingreso en un paso atómico.",
        target: "preseleccion-tabla",
        placement: "top",
        optional: true,
      },
      {
        title: "Convocatorias y cupos",
        body: "Desde el menú lateral pasas a Convocatorias para configurar fechas, instrucciones y cupos por grado.",
        target: { desktop: "panel-menu", mobile: "panel-menu-mobile" },
        placement: "bottom-start",
      },
    ],
  },
];
