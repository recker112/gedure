/**
 * Guías interactivas del módulo Comunicación (`/gedure/comunicacion`).
 */
export default [
  {
    key: "comunicacion.gestion",
    title: "Gestión de comunicación",
    description: "Administra comunicados con audiencia dirigida, noticias y la bandeja de soporte.",
    kind: "screen",
    version: 1,
    permission: [
      "comunicacion.comunicado.show",
      "comunicacion.noticia.show",
      "comunicacion.soporte.show",
    ],
    autoStart: { route: "/gedure/comunicacion" },
    steps: [
      {
        title: "Crear un comunicado",
        body: "Redacta borradores con el editor de formato, calcula la audiencia antes de enviar y decide si también va por correo.",
        target: "comunicacion-nuevo",
        placement: "bottom-end",
        permission: "comunicacion.comunicado.create",
        optional: true,
      },
      {
        title: "Filtrar comunicados",
        body: "Busca por título o filtra por estado y prioridad para localizar rápidamente borradores o envíos publicados.",
        target: "comunicacion-filtros",
        placement: "bottom",
        optional: true,
      },
      {
        title: "Seguimiento de lecturas",
        body: "En cada comunicado enviado puedes abrir el panel de lecturas para ver quién ya lo abrió y quién sigue pendiente.",
        target: null,
      },
      {
        title: "Noticias y soporte unificado",
        body: "Desde el menú lateral pasas a Noticias (públicas y privadas con galería) y a la bandeja de Soporte y contacto web.",
        target: { desktop: "panel-menu", mobile: "panel-menu-mobile" },
        placement: "bottom-start",
      },
    ],
  },
];
