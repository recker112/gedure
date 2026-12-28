/**
 * Guías interactivas del módulo Usuarios (`/gedure/usuarios`).
 */
export default [
  {
    key: "usuarios.gestion",
    title: "Gestión de usuarios y estudiantes",
    description: "Administra cuentas, filtros, roles, estudiantes e importación masiva.",
    kind: "screen",
    version: 1,
    permission: "usuarios.usuario.show",
    autoStart: { route: "/gedure/usuarios" },
    steps: [
      {
        title: "Registrar una cuenta",
        body: "Crea nuevos usuarios asignándoles su rol inicial; la persona completará sus datos al activar su enlace por correo.",
        target: "usuarios-nuevo",
        placement: "bottom-end",
        permission: "usuarios.usuario.create",
        optional: true,
      },
      {
        title: "Buscar y filtrar",
        body: "Encuentra cuentas por nombre, cédula o correo, y filtra por rol o estado en cualquier momento.",
        target: "usuarios-filtros",
        placement: "bottom",
        optional: true,
      },
      {
        title: "Ficha y acciones en bloque",
        body: "Pulsa cualquier fila para editar datos, roles, permisos o seguridad; también puedes seleccionar varias cuentas para asignar roles en bloque.",
        target: "usuarios-lista",
        placement: "top",
        optional: true,
      },
      {
        title: "Estudiantes e importación masiva",
        body: "Usa el menú lateral para ir al registro de estudiantes o cargar archivos Excel/CSV de importación.",
        target: { desktop: "panel-menu", mobile: "panel-menu-mobile" },
        placement: "bottom-start",
      },
    ],
  },
];
