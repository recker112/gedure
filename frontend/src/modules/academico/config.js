/**
 * MUI
 */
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
  permission: ["academico.periodo.show"],
  menu: [
    {
      title: "Periodos y lapsos",
      icon: CalendarMonthOutlinedIcon,
      index: true,
      permission: "academico.periodo.show",
    },
  ],
};

export default academico;
