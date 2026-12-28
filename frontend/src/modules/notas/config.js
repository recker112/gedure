/**
 * MUI
 */
import GradingOutlinedIcon from "@mui/icons-material/GradingOutlined";

/**
 * Permisos que habilitan el acceso al módulo de Notas (basta uno).
 */
export const NOTAS_MODULE_PERMISSIONS = [
  "notas.nota.show",
  "notas.nota.update",
  "notas.nota.corregir",
];

/**
 * Módulo de carga de notas (Fase 3): planillas por lapso, cuaderno opcional
 * de evaluaciones, sábana digital y cierre académico.
 * Solo metadatos (sin pantallas): lo importa `apps/registry.js`.
 */
const notas = {
  key: "notas",
  title: "Notas",
  icon: GradingOutlinedIcon,
  permission: NOTAS_MODULE_PERMISSIONS,
  menu: [
    {
      title: "Carga de notas",
      icon: GradingOutlinedIcon,
      index: true,
      permission: NOTAS_MODULE_PERMISSIONS,
    },
  ],
};

export default notas;
