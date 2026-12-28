import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import NewspaperOutlinedIcon from "@mui/icons-material/NewspaperOutlined";
import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";

const COMUNICADO_PERMS = [
  "comunicacion.comunicado.show",
  "comunicacion.comunicado.create",
  "comunicacion.comunicado.update",
];

const NOTICIA_PERMS = [
  "comunicacion.noticia.show",
  "comunicacion.noticia.create",
  "comunicacion.noticia.update",
];

const SOPORTE_PERMS = [
  "comunicacion.soporte.show",
  "comunicacion.soporte.update",
];

export default {
  key: "comunicacion",
  title: "Comunicación",
  icon: CampaignOutlinedIcon,
  permission: [...COMUNICADO_PERMS, ...NOTICIA_PERMS, ...SOPORTE_PERMS],
  menu: [
    {
      title: "Comunicados",
      icon: CampaignOutlinedIcon,
      index: true,
      permission: COMUNICADO_PERMS,
    },
    {
      title: "Noticias",
      icon: NewspaperOutlinedIcon,
      path: "noticias",
      permission: NOTICIA_PERMS,
    },
    {
      title: "Soporte",
      icon: SupportAgentOutlinedIcon,
      path: "soporte",
      permission: SOPORTE_PERMS,
    },
  ],
};
