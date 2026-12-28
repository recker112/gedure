/**
 * MUI
 */
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";

/**
 * Permisos que habilitan la pantalla Deudas y lotes (basta uno).
 */
export const DEUDAS_PERMISSIONS = [
  "finanzas.deuda.show",
  "finanzas.deuda.create",
  "finanzas.deuda.update",
];

/**
 * Permisos que habilitan la pantalla Pagos y conciliación (basta uno).
 */
export const PAGOS_PERMISSIONS = [
  "finanzas.pago.show",
  "finanzas.pago.verificar",
  "finanzas.conciliacion.create",
];

/**
 * Permisos que habilitan la pantalla Monederos.
 */
export const MONEDEROS_PERMISSIONS = [
  "finanzas.monedero.show",
];

/**
 * Permisos que habilitan la pantalla Morosidad.
 */
export const MOROSIDAD_PERMISSIONS = [
  "finanzas.deuda.show",
];

/**
 * Permisos que habilitan la pantalla Configuración y BCV (basta uno).
 */
export const CONFIG_BCV_PERMISSIONS = [
  "finanzas.tasa.update",
  "finanzas.configuracion.update",
  "finanzas.concepto.update",
];

/**
 * Permisos que habilitan el acceso al módulo de Finanzas (basta uno).
 */
export const FINANZAS_MODULE_PERMISSIONS = [
  ...DEUDAS_PERMISSIONS,
  ...PAGOS_PERMISSIONS,
  ...MONEDEROS_PERMISSIONS,
  ...CONFIG_BCV_PERMISSIONS,
];

/**
 * Módulo de Finanzas (Fase 5). Solo metadatos (sin pantallas):
 * lo importa `apps/registry.js`.
 */
const finanzas = {
  key: "finanzas",
  title: "Finanzas",
  icon: AccountBalanceWalletOutlinedIcon,
  permission: FINANZAS_MODULE_PERMISSIONS,
  menu: [
    {
      title: "Deudas y lotes",
      icon: ReceiptLongOutlinedIcon,
      index: true,
      permission: DEUDAS_PERMISSIONS,
    },
    {
      title: "Pagos y conciliación",
      icon: AccountBalanceOutlinedIcon,
      path: "pagos",
      permission: PAGOS_PERMISSIONS,
    },
    {
      title: "Monederos",
      icon: PaymentsOutlinedIcon,
      path: "monederos",
      permission: MONEDEROS_PERMISSIONS,
    },
    {
      title: "Morosidad",
      icon: ReportProblemOutlinedIcon,
      path: "morosidad",
      permission: MOROSIDAD_PERMISSIONS,
    },
    {
      title: "Configuración y BCV",
      icon: SettingsOutlinedIcon,
      path: "configuracion",
      permission: CONFIG_BCV_PERMISSIONS,
    },
  ],
};

export default finanzas;
