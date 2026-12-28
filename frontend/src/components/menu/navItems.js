/**
 * Icons
 */
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import NewspaperOutlinedIcon from "@mui/icons-material/NewspaperOutlined";
import MailOutlineIcon from "@mui/icons-material/MailOutlined";

/**
 * Enlaces de la navegación pública. Única lista: la usan el AppBar, el menú
 * móvil y el footer. `end` hace que "Inicio" solo se marque en "/".
 */
export const navItems = [
  { label: "Inicio", to: "/", end: true, Icon: HomeOutlinedIcon },
  { label: "Nosotros", to: "/nosotros", Icon: SchoolOutlinedIcon },
  { label: "Noticias", to: "/noticias", Icon: NewspaperOutlinedIcon },
  { label: "Preselección", to: "/preseleccion", Icon: HowToRegOutlinedIcon },
  { label: "Contacto", to: "/contactanos", Icon: MailOutlineIcon },
];

/** Acceso a la plataforma sin sesión (login de Gedure: /auth). Con sesión: SessionButton. */
export const loginItem = { label: "Iniciar sesión", to: "/auth" };
