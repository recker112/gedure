/**
 * Etapas y menciones académicas vigentes en la U.E.P. A.P.E.P. «La Candelaria».
 * Desde 1.º hasta 6.º año todos los estudiantes cursan directamente su mención
 * de Media Técnica (no existe Media General).
 */
export const baseStages = [
  {
    title: "Educación Primaria",
    range: "1.º a 6.º grado",
    description: "Primeros pasos en lectura, escritura y cálculo, acompañados de formación humana y valores cristianos.",
  },
  {
    title: "Centro Taller Artesanal",
    range: "6.º grado · Escuelas Amigas",
    description: "Talleres pre-vocacionales en dos turnos para estudiantes de las escuelas de la comunidad.",
  },
];

export const technicalMentions = [
  {
    title: "Media Técnica en Telemática",
    range: "1.º a 6.º año",
    description: "Formación integral en redes, sistemas y tecnología aplicada, con pasantías profesionales en el último año.",
  },
  {
    title: "Media Técnica en Administración",
    range: "1.º a 6.º año",
    description: "Gestión administrativa, procesos organizacionales y finanzas, con prácticas profesionales en empresas de la zona.",
  },
  {
    title: "Media Técnica en Contabilidad",
    range: "1.º a 6.º año",
    description: "Formación contable y financiera orientada al ejercicio técnico real, culminando con pasantías en 6.º año.",
  },
];

export const levels = [...baseStages, ...technicalMentions];
