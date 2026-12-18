/**
 * MUI
 */
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";

/**
 * Permisos que habilitan el acceso al módulo de Documentos (basta uno).
 */
export const DOCUMENTOS_MODULE_PERMISSIONS = [
  "documentos.plantilla.update",
  "documentos.plantel.update",
];

/**
 * Módulo de Documentos (Fase 4): boletas PDF, documentos oficiales del MPPE,
 * plantillas Word y configuración institucional del plantel.
 * Solo metadatos (sin pantallas): lo importa `apps/registry.js`.
 */
const documentos = {
  key: "documentos",
  title: "Documentos",
  icon: DescriptionOutlinedIcon,
  permission: DOCUMENTOS_MODULE_PERMISSIONS,
  menu: [
    {
      title: "Plantillas Word",
      icon: ArticleOutlinedIcon,
      path: "plantillas",
      permission: "documentos.plantilla.update",
    },
    {
      title: "Datos del plantel",
      icon: AccountBalanceOutlinedIcon,
      path: "plantel",
      permission: "documentos.plantel.update",
    },
  ],
};

export default documentos;
