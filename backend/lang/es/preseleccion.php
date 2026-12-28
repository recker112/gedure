<?php

return [
    'estado_convocatoria' => [
        'borrador' => 'Borrador',
        'abierta' => 'Abierta',
        'cerrada' => 'Cerrada',
    ],

    'estado_solicitud' => [
        'pendiente' => 'Pendiente',
        'en_revision' => 'En revisión',
        'citado' => 'Citado a entrevista',
        'lista_espera' => 'Lista de espera',
        'aceptada' => 'Aceptada',
        'rechazada' => 'Rechazada',
        'cancelada' => 'Cancelada',
    ],

    'convocatoria_creada' => 'Convocatoria creada en borrador.',
    'convocatoria_actualizada' => 'Convocatoria actualizada.',
    'convocatoria_abierta' => 'Convocatoria abierta para recibir solicitudes.',
    'convocatoria_cerrada' => 'Convocatoria cerrada.',
    'convocatoria_eliminada' => 'Convocatoria eliminada.',
    'convocatoria_no_encontrada' => 'Convocatoria no encontrada.',
    'convocatoria_periodo_cerrado' => 'No puedes asociar una convocatoria a un periodo escolar cerrado.',
    'convocatoria_periodo_con_solicitudes' => 'No puedes cambiar el periodo escolar porque la convocatoria ya tiene solicitudes registradas.',
    'convocatoria_ya_abierta' => 'Esta convocatoria ya se encuentra abierta.',
    'convocatoria_otra_abierta' => 'Ya existe otra convocatoria abierta. Ciérrala antes de abrir una nueva.',
    'convocatoria_sin_grados_activos' => 'Debes habilitar al menos un grado o año para mantener abierta la convocatoria.',
    'convocatoria_no_abierta_para_cerrar' => 'Solo se puede cerrar una convocatoria que esté abierta.',
    'convocatoria_abierta_no_eliminable' => 'No puedes eliminar una convocatoria abierta. Ciérrala primero.',
    'convocatoria_con_solicitudes_no_eliminable' => 'No puedes eliminar una convocatoria que ya tiene solicitudes registradas.',

    'convocatoria_no_abierta' => 'No hay una convocatoria de preselección abierta en este momento.',
    'grado_no_habilitado' => 'El grado o mención seleccionado no está habilitado en la convocatoria actual.',
    'aspirante_cedula_requerida_media' => 'La cédula del aspirante es obligatoria para Educación Media Técnica.',
    'solicitud_duplicada_activa' => 'Ya existe una solicitud activa registrada para esta cédula en la convocatoria actual.',
    'solicitud_recibida' => 'Hemos recibido tu solicitud de preselección. Conserva tu código para consultar el estado.',
    'consulta_no_encontrada' => 'No encontramos una solicitud con ese código y cédula de representante.',
];
