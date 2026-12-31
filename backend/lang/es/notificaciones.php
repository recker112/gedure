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

    'cuenta_activada' => [
        'title' => 'Invitación aceptada',
        'body' => ':nombre (:username) activó su cuenta en Gedure.',
    ],

    'preferencias_actualizadas' => 'Preferencias de notificaciones actualizadas.',

    'preferencias' => [
        'preseleccion_recibida' => [
            'label' => 'Nuevas solicitudes de preselección',
            'description' => 'Avisos cuando ingresa una nueva postulación desde el formulario público.',
        ],
        'pago_reportado' => [
            'label' => 'Pagos reportados',
            'description' => 'Avisos cuando un representante reporta un pago pendiente de verificación.',
        ],
        'soporte_creado' => [
            'label' => 'Reportes de soporte y contacto',
            'description' => 'Avisos cuando se crea un reporte interno o llega un mensaje desde el sitio web.',
        ],
        'trabajo_finalizado' => [
            'label' => 'Procesos en segundo plano',
            'description' => 'Avisos al finalizar importaciones, lotes de boletas, deudas, conciliaciones o comunicados.',
        ],
        'cuenta_activada' => [
            'label' => 'Invitaciones aceptadas',
            'description' => 'Avisos cuando una persona a la que invitaste manualmente activa su cuenta.',
        ],
        'comunicado_publicado' => [
            'label' => 'Comunicados institucionales',
            'description' => 'Avisos cuando se publica un nuevo comunicado dirigido a tu cuenta.',
        ],
        'boleta_publicada' => [
            'label' => 'Boletas publicadas',
            'description' => 'Avisos cuando se publica una nueva boleta de tus estudiantes.',
        ],
        'deuda_creada' => [
            'label' => 'Nuevas deudas registradas',
            'description' => 'Avisos cuando se asignan nuevos cargos o mensualidades a tus estudiantes.',
        ],
    ],
];
