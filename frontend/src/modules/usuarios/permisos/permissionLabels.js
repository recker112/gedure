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
  "mis-finanzas": "Mis finanzas",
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
  concepto: "Conceptos y tarifas",
  monedero: "Monederos",
  tasa: "Tasa BCV",
  configuracion: "Configuración financiera",
  cuenta: "Estado de cuenta",
  pago: "Pagos",
  conciliacion: "Conciliaciones bancarias",
  noticia: "Noticias",
  comunicado: "Comunicados",
  soporte: "Soporte y contacto",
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
  transferir: "Transferir saldo",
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
  { value: "monedero_ajustado", label: "Ajuste manual en monedero" },
  { value: "monedero_transferencia", label: "Transferencia de monedero" },
  { value: "pago_verificado", label: "Pago verificado" },
  { value: "pago_rechazado", label: "Pago rechazado" },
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
  "finanzas.deuda.show": "Ver deudas, resumen, lotes y morosidad",
  "finanzas.deuda.create": "Crear deudas individuales y lotes",
  "finanzas.deuda.update": "Registrar abonos, exonerar, anular y exenciones",
  "finanzas.concepto.update": "Gestionar conceptos de cobro y tarifas",
  "finanzas.monedero.show": "Ver saldos y movimientos de monederos",
  "finanzas.monedero.update": "Ajustar saldo de monederos manualmente",
  "finanzas.monedero.transferir": "Transferir saldo entre cuentas",
  "finanzas.tasa.update": "Sincronizar y registrar tasa oficial BCV",
  "finanzas.configuracion.update": "Editar configuración financiera y mora",
  "finanzas.pago.show": "Ver pagos reportados, comprobantes y conciliaciones",
  "finanzas.pago.verificar": "Aprobar/rechazar pagos, re-conciliar e ignorar movimientos",
  "finanzas.conciliacion.create": "Cargar estados de cuenta y descargar plantilla",
  "mis-finanzas.cuenta.show": "Ver saldo, deudas y pagar con monedero",
  "mis-finanzas.monedero.transferir": "Transferir saldo propio por cédula exacta",
  "mis-finanzas.pago.create": "Reportar pagos bancarios y cancelar reportes propios",
  "comunicacion.noticia.show": "Listar y ver noticias (incluyendo borradores y privadas)",
  "comunicacion.noticia.create": "Crear noticias en borrador",
  "comunicacion.noticia.update": "Editar, publicar, archivar y gestionar imágenes de noticias",
  "comunicacion.noticia.destroy": "Eliminar noticias",
  "comunicacion.comunicado.show": "Listar y ver comunicados y seguimiento de lecturas",
  "comunicacion.comunicado.create": "Crear borradores de comunicados",
  "comunicacion.comunicado.update": "Editar borradores, publicar/enviar y archivar comunicados",
  "comunicacion.comunicado.destroy": "Eliminar comunicados en borrador o archivados",
  "comunicacion.soporte.show": "Ver bandeja unificada de soporte y contacto web",
  "comunicacion.soporte.update": "Cambiar estado y responder reportes de soporte y contacto",
};

export function permissionActionLabel(permission) {
  const key = String(permission);
  if (PERMISSION_ACTION_OVERRIDES[key]) return PERMISSION_ACTION_OVERRIDES[key];
  const parts = key.split(".");
  const action = parts.slice(2).join(".");
  return ACTION_LABELS[action] ?? permission;
}

export { formatDate, formatDateTime } from "../../../components/utils/dates";
