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
];
