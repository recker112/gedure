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
];
