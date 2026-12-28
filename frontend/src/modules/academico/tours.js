/**
 * Guías interactivas del módulo Académico (`/gedure/academico`).
 */
export default [
  {
    key: "academico.gestion",
    title: "Estructura académica",
    description: "Organiza periodos escolares, lapsos, planes de estudio y secciones.",
    kind: "screen",
    version: 1,
    permission: "academico.periodo.show",
    autoStart: { route: "/gedure/academico" },
    steps: [
      {
        title: "Periodos y lapsos manuales",
        body: "Controla el ciclo de vida de cada periodo escolar y sus 3 lapsos (activar, abrir o cerrar carga de notas y cerrar periodo).",
        target: null,
      },
      {
        title: "Crear un periodo escolar",
        body: "Al crear un periodo se generan automáticamente sus 3 lapsos en borrador dentro del rango de fechas que elijas.",
        target: "academico-nuevo-periodo",
        placement: "bottom-end",
        permission: "academico.periodo.create",
        optional: true,
      },
      {
        title: "Seguimiento de cada periodo",
        body: "Aquí ves el periodo activo, los borradores y el historial cerrado, con acceso directo a la transición de año escolar.",
        target: "academico-periodos",
        placement: "top",
        optional: true,
      },
      {
        title: "Planes, materias y secciones",
        body: "Abre el menú para gestionar planes de estudio, pensum, materias, secciones e inscripciones.",
        target: { desktop: "panel-menu", mobile: "panel-menu-mobile" },
        placement: "bottom-start",
      },
    ],
  },
];
