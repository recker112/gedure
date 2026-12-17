/**
 * Catálogo declarativo de las acciones y diálogos de confirmación de la
 * pestaña Seguridad de una persona.
 */

const ACTION_DEFINITIONS = [
  {
    key: "activacion",
    flag: "canResendActivation",
    title: "Reenviar enlace de activación",
    description: "Envía un correo nuevo para elegir contraseña; el enlace anterior dejará de valer.",
    buttonLabel: "Reenviar enlace",
    color: "primary",
  },
  {
    key: "sesiones",
    flag: "canCloseSessions",
    title: "Cerrar todas sus sesiones",
    description: "Revoca todos los dispositivos conectados; tendrá que volver a iniciar sesión.",
    buttonLabel: "Cerrar sesiones",
    color: "warning",
  },
  {
    key: "suspender",
    flag: "canSuspend",
    title: "Suspender cuenta",
    description: "Bloquea el acceso de forma temporal y cierra sus sesiones sin borrar datos.",
    buttonLabel: "Suspender",
    color: "warning",
  },
  {
    key: "reactivar",
    flag: "canReactivate",
    title: "Reactivar cuenta",
    description: "Levanta la suspensión y permite volver a iniciar sesión.",
    buttonLabel: "Reactivar",
    color: "primary",
  },
  {
    key: "baja",
    flag: "canDeactivate",
    title: "Dar de baja",
    description: "Desactiva la cuenta, cierra sus sesiones y la oculta del listado activo.",
    buttonLabel: "Dar de baja",
    color: "error",
  },
  {
    key: "restaurar",
    flag: "canRestore",
    title: "Restaurar cuenta",
    description: "Vuelve a habilitar la cuenta y limpia cualquier suspensión previa.",
    buttonLabel: "Restaurar",
    color: "primary",
  },
];

export function getSeguridadActions(perms) {
  return ACTION_DEFINITIONS.filter((action) => Boolean(perms?.[action.flag]));
}

export function getSeguridadDialog(type, usuario) {
  if (!type || !usuario) return null;

  const dialogs = {
    activacion: {
      title: "¿Reenviar enlace de activación?",
      text: `Se enviará un nuevo enlace a ${usuario.email}. El enlace anterior dejará de funcionar.`,
      confirmLabel: "Reenviar",
      color: "primary",
    },
    sesiones: {
      title: "¿Cerrar todas sus sesiones?",
      text: `${usuario.name} deberá volver a iniciar sesión en todos sus dispositivos.`,
      confirmLabel: "Cerrar sesiones",
      color: "warning",
    },
    suspender: {
      title: "¿Suspender esta cuenta?",
      text: `${usuario.name} no podrá acceder a Gedure y se cerrarán sus sesiones activas. No se enviará correo de aviso.`,
      confirmLabel: "Suspender",
      color: "warning",
    },
    reactivar: {
      title: "¿Reactivar esta cuenta?",
      text: `${usuario.name} recuperará el acceso a su cuenta.`,
      confirmLabel: "Reactivar",
      color: "primary",
    },
    baja: {
      title: "¿Dar de baja esta cuenta?",
      text: `${usuario.name} dejará de poder iniciar sesión y pasará al archivo de bajas. Podrás restaurarla más adelante.`,
      confirmLabel: "Dar de baja",
      color: "error",
    },
    restaurar: {
      title: "¿Restaurar esta cuenta?",
      text: `${usuario.name} volverá a estar disponible en el listado activo.`,
      confirmLabel: "Restaurar",
      color: "primary",
    },
  };

  return dialogs[type] ?? null;
}
