<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Retención de documentos oficiales emitidos (días)
    |--------------------------------------------------------------------------
    |
    | `model:prune` elimina los archivos `.docx` de `documentos_emitidos` con
    | más de estos días de antigüedad para mantener controlado el espacio en
    | disco. Cualquier documento puede volver a emitirse bajo demanda.
    */
    'retencion_dias' => (int) env('DOCUMENTOS_RETENCION_DIAS', 90),

    /*
    |--------------------------------------------------------------------------
    | Límites de archivos subidos desde el panel (KB)
    |--------------------------------------------------------------------------
    */
    'escudo_max_kb' => 2048,
    'plantilla_max_kb' => 5120,

    /*
    |--------------------------------------------------------------------------
    | Rutas de recursos embebidos por defecto
    |--------------------------------------------------------------------------
    */
    'escudo_defecto' => resource_path('assets/escudo.png'),
    'plantillas_base_dir' => resource_path('documentos/plantillas'),

    /*
    |--------------------------------------------------------------------------
    | Valores por defecto del plantel (creación inicial de configuracion_plantel)
    |--------------------------------------------------------------------------
    */
    'plantel_defecto' => [
        'nombre' => 'Complejo Educativo Privado APEP «La Candelaria»',
        'nombre_corto' => 'C.E.P. APEP La Candelaria',
        'dependencia' => 'Privada',
    ],
];
