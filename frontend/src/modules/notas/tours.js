/**
 * Guías interactivas del módulo Notas (`/gedure/notas`).
 */
export default [
  {
    key: "notas.carga",
    title: "Carga de notas docentes",
    description: "Aprende a ubicar tus materias, cargar calificaciones y proteger tus borradores.",
    kind: "screen",
    version: 1,
    permission: ["notas.nota.update", "notas.nota.show", "notas.nota.corregir"],
    autoStart: { route: "/gedure/notas" },
    steps: [
      {
        title: "Estado de la carga",
        body: "Este indicador te muestra si el lapso seleccionado admite edición o se encuentra en solo lectura.",
        target: "notas-estado",
        placement: "bottom-end",
        optional: true,
      },
      {
        title: "Filtros de periodo y lapso",
        body: "Cambia de periodo escolar, lapso o filtra por plan y materia cuando tienes varias secciones asignadas.",
        target: "notas-filtros",
        placement: "bottom",
        optional: true,
      },
      {
        title: "Planilla, cuaderno y sábana",
        body: "Desde cada sección entras a la planilla definitiva del lapso, al cuaderno de evaluaciones opcional o a la sábana consolidada.",
        target: "notas-secciones",
        placement: "top",
        optional: true,
      },
      {
        title: "Protección de borradores",
        body: "Si el estado de carga cambia mientras editas calificaciones, verás un aviso sin perder los cambios que aún no guardaste.",
        target: null,
      },
      {
        title: "Avisos importantes",
        body: "Revisa la campana para enterarte de aperturas, cierres de lapso y comunicados del plantel.",
        target: "panel-notificaciones",
        placement: "bottom-end",
      },
    ],
  },
];
