/**
 * Guías interactivas del portal Mis estudiantes (`/gedure/mis-estudiantes`).
 */
export default [
  {
    key: "mis-estudiantes.portal",
    title: "Consulta de mis estudiantes",
    description: "Revisa la ficha, calificaciones publicadas y boletas PDF de tus representados.",
    kind: "screen",
    version: 1,
    permission: "mis-estudiantes.estudiante.show",
    visible: (user) => Boolean(user?.tiene_estudiantes),
    autoStart: { route: "/gedure/mis-estudiantes" },
    steps: [
      {
        title: "Tus estudiantes vinculados",
        body: "Aquí ves únicamente a los estudiantes vinculados a tu cuenta escolar en modo de lectura.",
        target: null,
      },
      {
        title: "Ficha, calificaciones y boletas",
        body: "Selecciona un estudiante para consultar sus datos, las notas de la última boleta publicada y descargar el PDF.",
        target: "mis-estudiantes-lista",
        placement: "top",
        optional: true,
      },
      {
        title: "Aviso de nuevas boletas",
        body: "Te avisaremos en la campana cada vez que el plantel publique una boleta actualizada.",
        target: "panel-notificaciones",
        placement: "bottom-end",
      },
    ],
  },
];
