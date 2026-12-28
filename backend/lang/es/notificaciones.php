<?php

return [
    'no_encontrada' => 'Notificación no encontrada',
    'marcada_leida' => 'Notificación marcada como leída',
    'todas_leidas' => 'Todas las notificaciones marcadas como leídas',

    'boleta_publicada' => [
        'title' => 'Boleta publicada',
        'body' => 'Ya está disponible la boleta de :estudiante (:periodo, corte :corte).',
    ],

    'pago_reportado' => [
        'title' => 'Nuevo pago por verificar',
        'body' => ':representante reportó un pago por Bs. :monto (ref. :referencia).',
    ],

    'pago_verificado' => [
        'title' => 'Pago verificado',
        'body' => 'Tu pago (ref. :referencia) fue verificado y se acreditaron $:usd a tu monedero.',
    ],

    'pago_rechazado' => [
        'title' => 'Pago rechazado',
        'body' => 'Tu pago (ref. :referencia) fue rechazado: :motivo',
    ],

    'deuda_creada' => [
        'title_una' => 'Nueva deuda registrada',
        'body_una' => 'Se registró «:descripcion» por :moneda :monto.',
        'title_varias' => 'Nuevas deudas registradas',
        'body_varias' => 'Se registraron :cantidad cargos por un total de :moneda :monto.',
    ],

    'trabajo_finalizado' => [
        'title_ok' => 'Proceso completado',
        'title_error' => 'Proceso con error',
    ],

    'comunicado_publicado' => [
        'title' => 'Nuevo comunicado',
        'body' => ':titulo',
    ],

    'soporte_creado' => [
        'title_panel' => 'Nuevo reporte de soporte',
        'title_web' => 'Nuevo mensaje de contacto web',
        'body' => ':codigo · :asunto',
    ],

    'soporte_respondido' => [
        'title' => 'Respuesta a tu reporte de soporte',
        'body' => 'Tu reporte :codigo (:asunto) fue actualizado.',
    ],

    'preseleccion_recibida' => [
        'title' => 'Nueva solicitud de preselección',
        'body' => ':codigo · :aspirante (:grado)',
    ],
];
