/**
 * MUI
 */
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";

/**
 * Módulo de autoservicio financiero para representantes (Fase 5).
 * Solo se muestra en el menú cuando tiene permiso Y `user.tiene_finanzas` es true.
 */
const misFinanzas = {
  key: "mis-finanzas",
  title: "Mis finanzas",
  icon: AccountBalanceWalletOutlinedIcon,
  permission: ["mis-finanzas.cuenta.show"],
  visible: (user) => Boolean(user?.tiene_finanzas),
};

export default misFinanzas;
