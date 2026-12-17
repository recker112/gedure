/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";

/**
 * Module
 */
import { formatDateTime } from "../../permisos/permissionLabels";

/**
 * Resumen contextual del estado actual de la cuenta en la pestaña Seguridad.
 */
export default function UserStatusNotice({ usuario }) {
  if (!usuario) return null;

  if (usuario.estado === "baja") {
    return (
      <Alert severity="error" variant="standard">
        <AlertTitle>Cuenta dada de baja</AlertTitle>
        Dada de baja el {formatDateTime(usuario.deleted_at)}
        {usuario.deleted_by?.name ? ` por ${usuario.deleted_by.name}` : ""}. No puede iniciar sesión y su ficha es de solo lectura.
      </Alert>
    );
  }

  if (usuario.estado === "suspendido") {
    return (
      <Alert severity="warning" variant="standard">
        <AlertTitle>Cuenta suspendida</AlertTitle>
        Suspendida el {formatDateTime(usuario.suspended_at)}
        {usuario.suspended_by?.name ? ` por ${usuario.suspended_by.name}` : ""}.
        {usuario.suspended_reason ? ` Motivo: ${usuario.suspended_reason}.` : ""}
      </Alert>
    );
  }

  if (usuario.estado === "pendiente") {
    return (
      <Alert severity="info" variant="standard">
        <AlertTitle>Pendiente de activación</AlertTitle>
        La cuenta fue creada el {formatDateTime(usuario.created_at)} y todavía no ha elegido su contraseña mediante el enlace de activación.
      </Alert>
    );
  }

  return (
    <Alert severity="success" variant="standard">
      <AlertTitle>Cuenta activa</AlertTitle>
      Activada el {formatDateTime(usuario.activated_at ?? usuario.created_at)}.
      {usuario.last_login_at ? ` Último acceso: ${formatDateTime(usuario.last_login_at)}.` : " Aún no registra inicios de sesión."}
    </Alert>
  );
}
