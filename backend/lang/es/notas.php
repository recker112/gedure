<?php

// Mensajes de dominio y etiquetas del módulo de notas (docs/fases/fase-3-notas.md).
return [
    // Etiquetas de enums
    'nota_literal' => [
        'A' => 'Alcanzó todas las competencias previstas con excelencia',
        'B' => 'Alcanzó todas las competencias previstas',
        'C' => 'Alcanzó la mayoría de las competencias previstas',
        'D' => 'Alcanzó algunas competencias y requiere acompañamiento',
        'E' => 'No alcanzó las competencias mínimas requeridas',
    ],
    'origen_nota' => [
        'directa' => 'Carga directa',
        'cuaderno' => 'Volcada desde cuaderno',
        'correccion' => 'Corrección administrativa',
    ],
    'accion_historial' => [
        'creada' => 'Nota cargada',
        'actualizada' => 'Nota actualizada',
        'corregida' => 'Corrección post-cierre',
        'volcada_cuaderno' => 'Volcada desde cuaderno',
    ],

    // Autorización y recursos
    'sin_acceso_planilla' => 'Solo puedes consultar o cargar notas en las materias y secciones que tienes asignadas',
    'sin_acceso_seccion' => 'Solo puedes consultar notas de las secciones donde tienes materias asignadas o eres docente guía',
    'sin_acceso_final_primaria' => 'Solo el docente guía de la sección o la administración puede confirmar la calificación final de Primaria',
    'nota_no_encontrada' => 'La nota solicitada no existe',
    'materia_fuera_pensum' => 'La materia no pertenece al pensum del grado de esta sección',
    'lapso_otro_periodo' => 'El lapso no pertenece al periodo escolar de esta sección',

    // Reglas de carga de lapso
    'carga_cerrada' => 'La carga de notas no está abierta para este lapso',
    'periodo_cerrado' => 'No se pueden cargar notas en un periodo escolar cerrado',
    'inscripcion_no_pertenece' => 'Una o más inscripciones no pertenecen como activas a esta sección',
    'nota_numerica_requerida' => 'En Media Técnica debes indicar una nota numérica entre 1 y 20',
    'nota_literal_prohibida' => 'En Media Técnica no se permiten notas literales',
    'nota_literal_requerida' => 'En Primaria debes indicar un literal (A–E) y su descripción cualitativa',
    'nota_numerica_prohibida' => 'En Primaria no se permiten notas numéricas',
    'notas_guardadas' => 'Notas guardadas correctamente',
    'notas_sin_cambios' => 'No había cambios pendientes por guardar',
    'nota_corregida' => 'Nota corregida correctamente',

    // Cuaderno de evaluaciones opcional
    'evaluacion_no_encontrada' => 'La evaluación parcial no existe',
    'evaluacion_creada' => 'Evaluación parcial creada',
    'evaluacion_actualizada' => 'Evaluación parcial actualizada',
    'evaluacion_eliminada' => 'Evaluación parcial eliminada',
    'calificaciones_guardadas' => 'Calificaciones parciales guardadas',
    'cuaderno_volcado' => 'Notas volcadas al lapso desde el cuaderno',
    'cuaderno_solo_numerica' => 'El cuaderno de evaluaciones ponderadas solo aplica a escala numérica (Media Técnica)',
    'cuaderno_lapso_cerrado' => 'No se puede modificar el cuaderno de un lapso cerrado',
    'cuaderno_porcentaje_excedido' => 'La suma de porcentajes de las evaluaciones no puede superar 100 %',
    'cuaderno_requiere_100' => 'Las evaluaciones del cuaderno deben sumar exactamente 100 % antes de volcar al lapso',
    'cuaderno_sin_calificaciones_volcar' => 'Ningún estudiante tiene todas las evaluaciones calificadas para volcar',

    // Revisión, materias pendientes y final de Primaria
    'revision_solo_numerica' => 'Las evaluaciones de revisión solo aplican a Media Técnica (escala numérica)',
    'revision_requiere_3_lapsos' => 'Deben estar cargados los 3 lapsos antes de registrar una evaluación de revisión',
    'revision_materia_ya_aprobada' => 'La materia ya está aprobada por promedio y no requiere revisión',
    'revision_requiere_forma_1' => 'Debes registrar primero la 1.ª forma de revisión antes de la 2.ª forma',
    'revision_forma_1_aprobada' => 'La materia ya fue aprobada en la 1.ª forma de revisión',
    'revision_guardada' => 'Evaluación de revisión registrada correctamente',
    'pendiente_ya_aprobada' => 'Esta materia pendiente ya fue aprobada',
    'pendiente_momento_duplicado' => 'Ya existe una evaluación registrada para ese momento',
    'pendiente_evaluacion_registrada' => 'Evaluación de materia pendiente registrada correctamente',
    'final_primaria_solo_literal' => 'La calificación final anual cualitativa solo aplica a Educación Primaria',
    'final_primaria_guardada' => 'Calificaciones finales de Primaria guardadas correctamente',
];
