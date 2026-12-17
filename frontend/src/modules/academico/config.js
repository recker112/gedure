/**
 * MUI
 */
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";

/**
 * Módulo de estructura académica (Fase 2): periodos escolares, lapsos,
 * planes de estudio, materias, secciones e inscripciones.
 * Solo metadatos (sin pantallas): lo importa `apps/registry.js`.
 */
const academico = {
  key: "academico",
  title: "Académico",
  icon: MenuBookOutlinedIcon,
  permission: ["academico.periodo.show", "academico.plan.show"],
  menu: [
    {
      title: "Periodos y lapsos",
      icon: CalendarMonthOutlinedIcon,
      index: true,
      permission: "academico.periodo.show",
    },
    {
      title: "Planes y materias",
      icon: AutoStoriesOutlinedIcon,
      path: "planes",
      permission: "academico.plan.show",
    },
  ],
};

export default academico;
