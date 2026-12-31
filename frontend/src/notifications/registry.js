import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import AssignmentTurnedInOutlinedIcon from "@mui/icons-material/AssignmentTurnedInOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlined";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import NotificationsOutlinedIcon from "@mui/icons-material/NotificationsOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";

/**
 * Registro visual por `type` de notificación (solo colores semánticos de paleta MUI).
 */
const NOTIFICATION_REGISTRY = {
  boleta_publicada: { icon: DescriptionOutlinedIcon, color: "primary" },
  pago_reportado: { icon: PaymentsOutlinedIcon, color: "warning" },
  pago_verificado: { icon: CheckCircleOutlineIcon, color: "success" },
  pago_rechazado: { icon: CancelOutlinedIcon, color: "error" },
  deuda_creada: { icon: AccountBalanceWalletOutlinedIcon, color: "info" },
  trabajo_finalizado: { icon: AssignmentTurnedInOutlinedIcon, color: "success" },
  comunicado_publicado: { icon: CampaignOutlinedIcon, color: "primary" },
  soporte_creado: { icon: SupportAgentOutlinedIcon, color: "warning" },
  soporte_respondido: { icon: SupportAgentOutlinedIcon, color: "info" },
  preseleccion_recibida: { icon: HowToRegOutlinedIcon, color: "info" },
  cuenta_activada: { icon: HowToRegOutlinedIcon, color: "success" },
};

const FALLBACK_META = {
  icon: NotificationsOutlinedIcon,
  color: "primary",
};

/**
 * Devuelve `{ icon, color }` para un `type` de notificación; cae a un icono
 * genérico si el `type` aún no está registrado.
 */
export function resolveNotificationMeta(type, data) {
  if (type === "trabajo_finalizado" && data?.es_error) {
    return { icon: ErrorOutlineIcon, color: "error" };
  }
  return NOTIFICATION_REGISTRY[type] ?? FALLBACK_META;
}
