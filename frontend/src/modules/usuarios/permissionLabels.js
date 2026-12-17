/**
 * Etiquetas legibles en español del módulo Usuarios (estados, sexo, módulos,
 * recursos, acciones y tipos de actividad) + formateadores de fecha.
 * Un permiso sin traducción muestra su nombre técnico.
 */

export const ESTADO_META = {
  activo: { label: "Activo", color: "success" },
  pendiente: { label: "Pendiente", color: "warning" },
  suspendido: { label: "Suspendido", color: "error" },
  baja: { label: "De baja", color: "default" },
};

export const SEXO_LABELS = {
  F: "Femenino",
  M: "Masculino",
};

export const MODULE_LABELS = {
  usuarios: "Usuarios",
  "mis-estudiantes": "Mis estudiantes",
  academico: "Académico",
  notas: "Notas",
  documentos: "Documentos",
  finanzas: "Finanzas",
  pagos: "Pagos",
  comunicacion: "Comunicación",
  preseleccion: "Preselección",
};

export const RESOURCE_LABELS = {
  usuario: "Personas",
  rol: "Roles",
  permiso: "Permisos directos",
  estudiante: "Estudiantes",
  periodo: "Periodos escolares",
  lapso: "Lapsos",
  seccion: "Secciones",
  nota: "Notas",
  deuda: "Deudas",
  pago: "Pagos",
};

export const ACTION_LABELS = {
  show: "Ver y listar",
  create: "Crear",
  update: "Editar",
  destroy: "Dar de baja / eliminar",
  importar: "Importar masivamente",
  exportar: "Exportar",
  abrir: "Abrir",
  cerrar: "Cerrar",
  verificar: "Verificar",
  conciliar: "Conciliar",
};

export const TIPO_ACTIVIDAD_OPTIONS = [
  { value: "", label: "Todos los eventos" },
  { value: "cuenta_creada", label: "Cuenta creada" },
  { value: "activacion_enviada", label: "Enlace de activación enviado" },
  { value: "cuenta_activada", label: "Cuenta activada" },
  { value: "login", label: "Inicio de sesión" },
  { value: "datos_actualizados", label: "Datos actualizados" },
  { value: "correo_cambiado", label: "Correo cambiado" },
  { value: "contrasena_cambiada", label: "Contraseña cambiada" },
  { value: "rol_cambiado", label: "Cambio de rol" },
  { value: "permiso_agregado", label: "Permiso directo concedido" },
  { value: "permiso_quitado", label: "Permiso directo revocado" },
  { value: "suspension", label: "Suspensión" },
  { value: "reactivacion", label: "Reactivación" },
  { value: "baja", label: "Baja" },
  { value: "restauracion", label: "Restauración" },
  { value: "sesiones_cerradas", label: "Sesiones cerradas" },
];

export function moduleLabel(key) {
  return MODULE_LABELS[key] ?? key;
}

export function resourceLabel(key) {
  return RESOURCE_LABELS[key] ?? key;
}

export function permissionActionLabel(permission) {
  const parts = String(permission).split(".");
  const action = parts.slice(2).join(".");
  return ACTION_LABELS[action] ?? permission;
}

const dateTimeFmt = new Intl.DateTimeFormat("es-VE", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const dateFmt = new Intl.DateTimeFormat("es-VE", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

/** Formatea una fecha ISO como "16 dic 2026, 21:15", o devuelve `fallback` si viene vacía. */
export function formatDateTime(iso, fallback = "—") {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return dateTimeFmt.format(date);
}

/** Formatea una fecha ISO como "16 dic 2026", o devuelve `fallback` si viene vacía. */
export function formatDate(iso, fallback = "—") {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return dateFmt.format(date);
}
