/**
 * MUI
 */
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";

/**
 * Módulo de vista de solo lectura para representantes (Fase 1, decisión 14).
 * En el menú solo se muestra si la persona tiene el permiso Y al menos un
 * estudiante vinculado (`user.tiene_estudiantes`); la ruta sigue protegida
 * únicamente por permiso.
 */
const misEstudiantes = {
  key: "mis-estudiantes",
  title: "Mis estudiantes",
  icon: SchoolOutlinedIcon,
  permission: ["mis-estudiantes.estudiante.show"],
  visible: (user) => Boolean(user?.tiene_estudiantes),
};

export default misEstudiantes;
