/**
 * Fixtures del módulo de Notas para pruebas de integración (Vitest).
 */

export const PERIODOS_NOTAS_FIXTURE = [
  {
    id: 1,
    nombre: "2026-2027",
    estado: "activo",
    lapsos: [
      { id: 101, numero: 1, nombre: "1er Lapso", estado: "cerrado", carga_abierta: false },
      { id: 102, numero: 2, nombre: "2do Lapso", estado: "activo", carga_abierta: true },
      { id: 103, numero: 3, nombre: "3er Lapso", estado: "pendiente", carga_abierta: false },
    ],
  },
  {
    id: 2,
    nombre: "2025-2026",
    estado: "cerrado",
    lapsos: [
      { id: 201, numero: 1, nombre: "1er Lapso", estado: "cerrado", carga_abierta: false },
    ],
  },
];

export const SECCIONES_NOTAS_FIXTURE = [
  {
    id: 10,
    periodo_escolar_id: 1,
    letra: "A",
    codigo: "1A-TEL",
    grado: "1.er Año",
    plan: "Telemática",
    nivel: "media_tecnica",
    escala: "numerica",
    es_docente_guia: true,
    inscripciones_count: 2,
    materias: [
      {
        id: 50,
        codigo: "MAT1",
        nombre: "Matemática",
        nombre_corto: "Mat",
        es_pasantia: false,
        profesor: { id: 7, name: "Prof. Ana Pérez" },
        tiene_cuaderno: true,
      },
      {
        id: 51,
        codigo: "CAS1",
        nombre: "Castellano",
        nombre_corto: "Cast",
        es_pasantia: false,
        profesor: { id: 8, name: "Prof. Luis Gómez" },
        tiene_cuaderno: false,
      },
    ],
  },
  {
    id: 20,
    periodo_escolar_id: 1,
    letra: "A",
    codigo: "3G-PRI",
    grado: "3.er Grado",
    plan: "Educación Primaria",
    nivel: "primaria",
    escala: "literal",
    es_docente_guia: true,
    inscripciones_count: 2,
    materias: [
      {
        id: 60,
        codigo: "PRI-INT",
        nombre: "Áreas integrales",
        nombre_corto: "Int",
        es_pasantia: false,
        profesor: { id: 9, name: "Maestra Carla Ríos" },
        tiene_cuaderno: false,
      },
    ],
  },
];

export const ESTUDIANTES_POR_SECCION_FIXTURE = {
  10: [
    {
      inscripcion_id: 1001,
      numero_lista: 1,
      estudiante: { id: 301, cedula: "30111222", nacionalidad: "V", nombres: "Diego", apellidos: "Alvarado" },
    },
    {
      inscripcion_id: 1002,
      numero_lista: 2,
      estudiante: { id: 302, cedula: "30333444", nacionalidad: "V", nombres: "Sofía", apellidos: "Briceño" },
    },
  ],
  20: [
    {
      inscripcion_id: 2001,
      numero_lista: 1,
      estudiante: { id: 401, cedula: "32111222", nacionalidad: "V", nombres: "Mateo", apellidos: "Castillo" },
    },
    {
      inscripcion_id: 2002,
      numero_lista: 2,
      estudiante: { id: 402, cedula: "32333444", nacionalidad: "V", nombres: "Lucía", apellidos: "Duarte" },
    },
  ],
};

export const NOTAS_LAPSO_INICIALES_FIXTURE = [
  {
    id: 5001,
    seccion_id: 10,
    inscripcion_id: 1001,
    materia_id: 50,
    lapso_id: 102,
    nota_numerica: 16,
    nota_literal: null,
    descripcion: null,
    origen: "directa",
    cargada_por: { id: 7, name: "Prof. Ana Pérez" },
    updated_at: "2026-12-10T10:00:00.000Z",
  },
  {
    id: 5002,
    seccion_id: 10,
    inscripcion_id: 1001,
    materia_id: 50,
    lapso_id: 101,
    nota_numerica: 8,
    nota_literal: null,
    descripcion: null,
    origen: "directa",
    cargada_por: { id: 7, name: "Prof. Ana Pérez" },
    updated_at: "2026-11-15T10:00:00.000Z",
  },
  {
    id: 5003,
    seccion_id: 20,
    inscripcion_id: 2001,
    materia_id: 60,
    lapso_id: 102,
    nota_numerica: null,
    nota_literal: "A",
    descripcion: "Demuestra excelente comprensión lectora y participa activamente.",
    origen: "directa",
    cargada_por: { id: 9, name: "Maestra Carla Ríos" },
    updated_at: "2026-12-10T11:00:00.000Z",
  },
];

export const HISTORIAL_INICIAL_FIXTURE = [
  {
    id: 9001,
    seccion_id: 10,
    entidad_tipo: "nota_lapso",
    entidad_id: 5001,
    inscripcion_id: 1001,
    materia_id: 50,
    lapso_id: 102,
    accion: "creada",
    valor_anterior: null,
    valor_nuevo: { nota_numerica: 16, nota_literal: null, descripcion: null },
    motivo: null,
    actor: { id: 7, name: "Prof. Ana Pérez" },
    estudiante: { id: 301, cedula: "30111222", nombres: "Diego", apellidos: "Alvarado" },
    materia: { id: 50, codigo: "MAT1", nombre: "Matemática" },
    lapso: { id: 102, numero: 2, nombre: "2do Lapso" },
    created_at: "2026-12-10T10:00:00.000Z",
  },
];
