/**
 * MUI
 */
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";

/**
 * Permisos que habilitan el acceso a la gestión de boletas PDF (basta uno).
 */
export const BOLETAS_PERMISSIONS = [
  "documentos.boleta.show",
  "documentos.boleta.generar",
  "documentos.boleta.publicar",
];

/**
 * Permisos que habilitan el acceso a documentos oficiales `.docx` (basta uno).
 */
export const OFICIALES_PERMISSIONS = [
  "documentos.oficial.show",
  "documentos.oficial.generar",
];

/**
 * Permisos que habilitan el acceso al módulo de Documentos (basta uno).
 */
export const DOCUMENTOS_MODULE_PERMISSIONS = [
  ...BOLETAS_PERMISSIONS,
  ...OFICIALES_PERMISSIONS,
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
      title: "Boletas",
      icon: PictureAsPdfOutlinedIcon,
      index: true,
      permission: BOLETAS_PERMISSIONS,
    },
    {
      title: "Documentos oficiales",
      icon: AssignmentOutlinedIcon,
      path: "oficiales",
      permission: OFICIALES_PERMISSIONS,
    },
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
