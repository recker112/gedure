/**
 * Guías interactivas del módulo Documentos (`/gedure/documentos`).
 */
export default [
  {
    key: "documentos.boletas",
    title: "Boletas y documentos oficiales",
    description: "Genera boletas PDF por sección, publícalas y emite documentos del MPPE.",
    kind: "screen",
    version: 1,
    permission: ["documentos.boleta.show", "documentos.boleta.generar", "documentos.boleta.publicar"],
    autoStart: { route: "/gedure/documentos" },
    steps: [
      {
        title: "Boletas PDF acumulativas",
        body: "Cada estudiante tiene una única boleta por periodo que se actualiza con cada lapso y se genera en segundo plano.",
        target: null,
      },
      {
        title: "Seleccionar periodo y sección",
        body: "Elige el periodo y la sección para consultar el estado de sus boletas, descargar PDF o el ZIP completo.",
        target: "boletas-filtros",
        placement: "bottom",
        optional: true,
      },
      {
        title: "Acciones del periodo",
        body: "Desde aquí puedes generar, publicar o despublicar en lote todas las boletas del periodo seleccionado.",
        target: "boletas-acciones",
        placement: "bottom-end",
        optional: true,
      },
      {
        title: "Oficiales, plantillas y plantel",
        body: "Usa el menú lateral para emitir Resumen Final, Notas Certificadas o Constancias, gestionar plantillas Word y editar los datos del plantel.",
        target: { desktop: "panel-menu", mobile: "panel-menu-mobile" },
        placement: "bottom-start",
      },
    ],
  },
];
