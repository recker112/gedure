/**
 * MUI
 */
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";

/**
 * Módulo de administración de usuarios, roles y permisos (Fase 1).
 * Solo metadatos (sin pantallas): lo importa `apps/registry.js`.
 */
const usuarios = {
  key: "usuarios",
  title: "Usuarios",
  icon: PeopleOutlineIcon,
  permission: "usuarios.usuario.show",
  menu: [
    {
      title: "Personas",
      icon: PersonOutlineIcon,
      index: true,
      permission: "usuarios.usuario.show",
    },
  ],
};

export default usuarios;
