import AssignmentIndOutlinedIcon from "@mui/icons-material/AssignmentIndOutlined";
import EventNoteOutlinedIcon from "@mui/icons-material/EventNoteOutlined";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";

const SOLICITUD_PERMS = [
  "preseleccion.solicitud.show",
  "preseleccion.solicitud.revisar",
  "preseleccion.solicitud.aceptar",
];

const CONVOCATORIA_PERMS = [
  "preseleccion.convocatoria.show",
  "preseleccion.convocatoria.update",
];

export default {
  key: "preseleccion",
  title: "Preselección",
  icon: HowToRegOutlinedIcon,
  permission: [...SOLICITUD_PERMS, ...CONVOCATORIA_PERMS],
  menu: [
    {
      title: "Solicitudes",
      icon: AssignmentIndOutlinedIcon,
      index: true,
      permission: SOLICITUD_PERMS,
    },
    {
      title: "Convocatorias",
      icon: EventNoteOutlinedIcon,
      path: "convocatorias",
      permission: CONVOCATORIA_PERMS,
    },
  ],
};
