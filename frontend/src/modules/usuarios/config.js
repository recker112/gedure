/**
 * MUI
 */
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

/**
 * Módulo de administración de usuarios, estudiantes, roles y permisos (Fase 1).
 * Solo metadatos (sin pantallas): lo importa `apps/registry.js`.
 */
const usuarios = {
  key: "usuarios",
  title: "Usuarios",
  icon: PeopleOutlineIcon,
  permission: ["usuarios.usuario.show", "usuarios.estudiante.show", "usuarios.usuario.importar"],
  menu: [
    {
      title: "Personas",
      icon: PersonOutlineIcon,
      index: true,
      permission: "usuarios.usuario.show",
    },
    {
      title: "Estudiantes",
      icon: SchoolOutlinedIcon,
      path: "estudiantes",
      permission: "usuarios.estudiante.show",
    },
    {
      title: "Importar",
      icon: UploadFileOutlinedIcon,
      path: "importar",
      permission: "usuarios.usuario.importar",
    },
  ],
};

export default usuarios;
