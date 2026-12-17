<?php

// Mensajes de dominio y etiquetas del módulo académico (docs/fases/fase-2-academico.md).
return [
    // Etiquetas de enums
    'estado_periodo' => [
        'borrador' => 'Borrador',
        'activo' => 'Activo',
        'cerrado' => 'Cerrado',
    ],
    'estado_lapso' => [
        'pendiente' => 'Pendiente',
        'activo' => 'Activo',
        'cerrado' => 'Cerrado',
    ],
    'nivel_educativo' => [
        'primaria' => 'Primaria',
        'media_tecnica' => 'Media Técnica',
    ],
    'escala_evaluacion' => [
        'literal' => 'Literal (A–E)',
        'numerica' => 'Numérica (1–20)',
    ],

    // Periodos escolares (PeriodoService)
    'periodo_no_encontrado' => 'El periodo escolar no existe',
    'periodo_creado' => 'Periodo escolar creado con sus 3 lapsos',
    'periodo_actualizado' => 'Periodo escolar actualizado',
    'periodo_eliminado' => 'Periodo escolar eliminado',
    'periodo_activado' => 'Periodo escolar activado',
    'periodo_cerrado' => 'Periodo escolar cerrado',
    'periodo_cerrado_no_editable' => 'No se puede editar un periodo escolar cerrado',
    'periodo_fechas_invalidas' => 'La fecha de fin debe ser posterior a la fecha de inicio',
    'periodo_fechas_fuera_lapsos' => 'Las fechas del periodo deben abarcar todos sus lapsos',
    'periodo_solo_borrador_eliminable' => 'Solo se puede eliminar un periodo escolar en borrador',
    'periodo_con_secciones_no_eliminable' => 'No se puede eliminar un periodo escolar que ya tiene secciones',
    'periodo_no_borrador_activar' => 'Solo se puede activar un periodo escolar en borrador',
    'periodo_ya_hay_activo' => 'Ya existe otro periodo escolar activo. Ciérralo antes de activar uno nuevo',
    'periodo_no_activo_cerrar' => 'Solo se puede cerrar un periodo escolar activo',
    'periodo_lapsos_sin_cerrar' => 'Debes cerrar los 3 lapsos antes de cerrar el periodo escolar',

    // Lapsos (LapsoService)
    'lapso_no_encontrado' => 'El lapso no existe',
    'lapso_actualizado' => 'Lapso actualizado',
    'lapso_activado' => 'Lapso activado',
    'lapso_carga_abierta' => 'Carga de notas abierta',
    'lapso_carga_cerrada' => 'Carga de notas cerrada',
    'lapso_cerrado' => 'Lapso cerrado',
    'lapso_cerrado_no_editable' => 'No se puede editar un lapso cerrado',
    'lapso_fechas_invalidas' => 'La fecha de fin del lapso debe ser igual o posterior a la fecha de inicio',
    'lapso_fechas_fuera_periodo' => 'Las fechas del lapso deben estar dentro del rango del periodo escolar',
    'lapso_periodo_no_activo' => 'Solo se puede activar un lapso cuando el periodo escolar está activo',
    'lapso_no_pendiente_activar' => 'Solo se puede activar un lapso pendiente',
    'lapso_ya_hay_activo' => 'Ya hay otro lapso activo en este periodo escolar',
    'lapso_anterior_sin_cerrar' => 'Debes cerrar el lapso anterior antes de activar este',
    'lapso_no_activo_abrir_carga' => 'Solo se puede abrir la carga de notas en un lapso activo',
    'lapso_carga_ya_abierta' => 'La carga de notas ya está abierta en este lapso',
    'lapso_no_activo_cerrar_carga' => 'Solo se puede cerrar la carga de notas en un lapso activo',
    'lapso_carga_ya_cerrada' => 'La carga de notas ya está cerrada en este lapso',
    'lapso_no_activo_cerrar' => 'Solo se puede cerrar un lapso activo',

    // Planes de estudio, grados, materias y pensum
    'plan_no_encontrado' => 'El plan de estudio no existe',
    'plan_creado' => 'Plan de estudio creado',
    'plan_actualizado' => 'Plan de estudio actualizado',
    'plan_eliminado' => 'Plan de estudio eliminado',
    'plan_con_secciones_no_eliminable' => 'No se puede eliminar un plan de estudio con secciones registradas',
    'plan_con_secciones_nivel_bloqueado' => 'No se puede cambiar el nivel de un plan de estudio que ya tiene secciones',
    'plan_ya_tiene_grados' => 'Este plan de estudio ya tiene grados configurados',
    'grados_plantilla_creados' => 'Se generaron los 6 grados del plan de estudio',

    'grado_no_encontrado' => 'El grado no existe',
    'grado_creado' => 'Grado creado',
    'grado_actualizado' => 'Grado actualizado',
    'grado_eliminado' => 'Grado eliminado',
    'grado_orden_duplicado' => 'Ya existe un grado con ese orden en este plan de estudio',
    'grado_en_uso_no_eliminable' => 'No se puede eliminar un grado que tiene secciones o historial académico',

    'pensum_actualizado' => 'Pensum actualizado',
    'pensum_materia_en_uso' => 'No se puede retirar del pensum una materia que ya tiene asignaciones en secciones de este grado',

    'materia_no_encontrada' => 'La materia no existe',
    'materia_creada' => 'Materia creada',
    'materia_actualizada' => 'Materia actualizada',
    'materia_eliminada' => 'Materia eliminada',
    'materia_en_uso_no_eliminable' => 'No se puede eliminar una materia que está en uso en algún pensum, asignación o materia pendiente',

    // Secciones y asignaciones
    'seccion_no_encontrada' => 'La sección no existe',
    'seccion_sin_acceso' => 'Solo puedes consultar las secciones donde tienes materias asignadas o eres docente guía',
    'seccion_creada' => 'Sección creada',
    'seccion_actualizada' => 'Sección actualizada',
    'seccion_eliminada' => 'Sección eliminada',
    'seccion_periodo_cerrado' => 'No se pueden crear ni modificar secciones en un periodo escolar cerrado',
    'seccion_plan_inactivo' => 'No se pueden crear secciones en un plan de estudio inactivo',
    'seccion_letra_duplicada' => 'Ya existe esa sección para el grado en este periodo escolar',
    'seccion_codigo_duplicado' => 'Ya existe una sección con ese código en este periodo escolar',
    'seccion_en_uso_no_eliminable' => 'No se puede eliminar una sección que ya tiene inscripciones o asignaciones',
    'profesor_invalido' => 'La persona seleccionada debe tener el rol de profesor y no estar dada de baja',
    'asignaciones_actualizadas' => 'Asignaciones de profesores actualizadas',
    'asignacion_periodo_cerrado' => 'No se pueden modificar asignaciones en un periodo escolar cerrado',
    'asignacion_materia_fuera_pensum' => 'Todas las materias asignadas deben pertenecer al pensum de este grado',
];
