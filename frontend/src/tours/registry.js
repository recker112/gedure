/**
 * Catálogo inicial de guías interactivas de Gedure (3–4 pasos por rol/contexto).
 */
export const tourList = [
  {
    key: "bienvenida.panel",
    title: "Bienvenida al panel de Gedure",
    description: "Conoce cómo moverte por tus módulos, notificaciones y cartelera.",
    kind: "welcome",
    version: 1,
    autoStart: { route: "/gedure" },
    steps: [
      {
        title: "Bienvenido a Gedure",
        body: "Desde aquí accedes a las herramientas disponibles para tu cuenta escolar.",
        target: null,
      },
      {
        title: "Notificaciones en tiempo real",
        body: "La campana te avisa de boletas publicadas, pagos, comunicados y respuestas de soporte.",
        target: "panel-notificaciones",
        placement: "bottom-end",
      },
      {
        title: "Menú y módulos",
        body: "Abre el menú para cambiar de módulo, entrar a la cartelera o ir a Ayuda y soporte.",
        target: { desktop: "panel-menu", mobile: "panel-menu-mobile" },
        placement: "bottom-start",
      },
      {
        title: "Cartelera institucional",
        body: "Aquí verás los últimos comunicados dirigidos a ti y las noticias del colegio.",
        target: "panel-cartelera",
        placement: "top",
        optional: true,
      },
    ],
  },
  {
    key: "guia.representante",
    title: "Portal financiero del representante",
    description: "Consulta deudas, saldo en monedero y reporta tus pagos.",
    kind: "screen",
    version: 1,
    permission: "mis-finanzas.cuenta.show",
    autoStart: { route: "/gedure/mis-finanzas" },
    steps: [
      {
        title: "Tus finanzas en un solo lugar",
        body: "Revisa tu saldo disponible, deudas pendientes y movimientos de tu monedero.",
        target: null,
      },
      {
        title: "Reporta tus pagos fácilmente",
        body: "Desde la pestaña de pagos puedes enviar la referencia y el comprobante para su verificación.",
        target: null,
      },
      {
        title: "Recibe confirmación automática",
        body: "Te notificaremos en la campana en cuanto tu pago sea verificado o si requiere ajuste.",
        target: "panel-notificaciones",
        placement: "bottom-end",
      },
    ],
  },
  {
    key: "guia.docente",
    title: "Carga de notas docentes",
    description: "Pasos rápidos para cargar y revisar tus calificaciones.",
    kind: "screen",
    version: 1,
    permission: "notas.nota.update",
    autoStart: { route: "/gedure/notas" },
    steps: [
      {
        title: "Panel de calificaciones",
        body: "Aquí aparecen tus secciones y materias asignadas con el estado del lapso actual.",
        target: null,
      },
      {
        title: "Protección de borradores",
        body: "Si el estado de carga cambia mientras editas notas, verás un aviso sin perder tu borrador.",
        target: null,
      },
      {
        title: "Avisos importantes",
        body: "Revisa la campana para enterarte de comunicados y cierres de lapso.",
        target: "panel-notificaciones",
        placement: "bottom-end",
      },
    ],
  },
  {
    key: "guia.comunicacion",
    title: "Gestión de comunicación",
    description: "Administra comunicados, noticias y la bandeja de soporte.",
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
        title: "Comunicados con audiencia dirigida",
        body: "Previsualiza destinatarios antes de publicar y realiza el seguimiento de lectura.",
        target: null,
      },
      {
        title: "Noticias públicas y privadas",
        body: "Publica en la web institucional o solo en la cartelera interna con portada y galería.",
        target: null,
      },
      {
        title: "Bandeja de soporte unificada",
        body: "Atiende tanto los reportes del panel como los mensajes enviados desde /contactanos.",
        target: { desktop: "panel-menu", mobile: "panel-menu-mobile" },
        placement: "bottom-start",
      },
    ],
  },
];

const TOUR_MAP = new Map(tourList.map((tour) => [tour.key, tour]));

export const tourByKey = (key) => TOUR_MAP.get(key);
