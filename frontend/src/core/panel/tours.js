/**
 * Guías interactivas de la carcasa del panel (`/gedure`).
 */
export default [
  {
    key: "bienvenida.panel",
    title: "Bienvenida al panel de Gedure",
    description: "Recorrido rápido por tus herramientas, menú, notificaciones, cartelera y cuenta.",
    kind: "welcome",
    version: 1,
    autoStart: { route: "/gedure" },
    steps: [
      {
        title: "Bienvenido a Gedure",
        body: "Desde aquí accedes a todos los módulos y avisos disponibles para tu cuenta escolar.",
        target: null,
      },
      {
        title: "Tus herramientas",
        body: "Cada tarjeta te lleva al módulo correspondiente según los permisos asignados a tu cuenta.",
        target: "panel-herramientas",
        placement: "top",
        optional: true,
      },
      {
        title: "Menú y cambio de módulo",
        body: "Abre el menú para navegar entre secciones del módulo activo o cambiar a otro módulo.",
        target: { desktop: "panel-menu", mobile: "panel-menu-mobile" },
        placement: "bottom-start",
      },
      {
        title: "Notificaciones en tiempo real",
        body: "La campana te avisa al instante de boletas publicadas, pagos, comunicados y respuestas de soporte.",
        target: "panel-notificaciones",
        placement: "bottom-end",
      },
      {
        title: "Cartelera institucional",
        body: "Consulta los comunicados oficiales recientes y entra a la cartelera completa para leerlos.",
        target: "panel-cartelera",
        placement: "top",
        optional: true,
      },
      {
        title: "Tu cuenta y preferencias",
        body: "Desde aquí accedes a Mi cuenta para cambiar tu contraseña, gestionar sesiones, ajustar el tema o repetir estas guías.",
        target: { desktop: "panel-cuenta", mobile: "panel-cuenta-mobile" },
        placement: "bottom-end",
      },
    ],
  },
];
