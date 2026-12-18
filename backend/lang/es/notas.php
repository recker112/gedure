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
];
