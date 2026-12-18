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
  plan: "Planes y materias",
  seccion: "Secciones",
  inscripcion: "Inscripciones",
  nota: "Notas",
  revision: "Revisiones y pendientes",
  sabana: "Sábana digital",
  boleta: "Boletas",
  oficial: "Documentos oficiales",
  plantilla: "Plantillas Word",
  plantel: "Datos del plantel",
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
  corregir: "Corregir post-cierre",
  abrir: "Abrir",
  cerrar: "Cerrar",
  generar: "Generar",
  publicar: "Publicar",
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

export const PERMISSION_ACTION_OVERRIDES = {
  "notas.nota.show": "Ver notas de todo el plantel",
  "notas.nota.update": "Ver y cargar notas (sus materias)",
  "notas.nota.corregir": "Corregir post-cierre (todo el plantel)",
  "notas.revision.update": "Registrar revisiones y pendientes",
  "notas.sabana.exportar": "Exportar sábana a Excel",
  "documentos.boleta.show": "Ver, listar y descargar boletas",
  "documentos.boleta.generar": "Generar y actualizar boletas",
  "documentos.boleta.publicar": "Publicar y despublicar boletas",
  "documentos.oficial.show": "Ver historial y descargar documentos oficiales",
  "documentos.oficial.generar": "Emitir documentos oficiales (.docx)",
  "documentos.plantilla.update": "Gestionar plantillas Word (.docx)",
  "documentos.plantel.update": "Ver y editar datos del plantel y escudo",
};

export function permissionActionLabel(permission) {
  const key = String(permission);
  if (PERMISSION_ACTION_OVERRIDES[key]) return PERMISSION_ACTION_OVERRIDES[key];
  const parts = key.split(".");
  const action = parts.slice(2).join(".");
  return ACTION_LABELS[action] ?? permission;
}

export { formatDate, formatDateTime } from "../../../components/utils/dates";
