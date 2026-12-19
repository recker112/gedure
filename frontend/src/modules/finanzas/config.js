/**
 * MUI
 */
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";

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
      title: "Configuración y BCV",
      icon: SettingsOutlinedIcon,
      path: "configuracion",
      permission: CONFIG_BCV_PERMISSIONS,
    },
  ],
};

export default finanzas;
