<?php

/**
 * Módulo de usuarios (docs/fases/fase-1-usuarios.md).
 */
return [

    /*
    |--------------------------------------------------------------------------
    | Activación de cuentas
    |--------------------------------------------------------------------------
    |
    | Días de validez del enlace de activación (§2.2, decisión 5) y días que se
    | conservan las activaciones usadas o caducadas antes de que `model:prune`
    | las borre.
    |
    */

    'activacion' => [
        'dias' => 7,
        'conservar_dias' => 30,
    ],

    /*
    |--------------------------------------------------------------------------
    | Importación masiva
    |--------------------------------------------------------------------------
    |
    | Límites de subida (`max_kb` = 5 MB, `max_filas` = 3000) y días de
    | retención antes de que `model:prune` borre el registro y su archivo (§4.7).
    |
    */

    'importacion' => [
        'max_kb' => 5120,
        'max_filas' => 3000,
        'conservar_dias' => 30,
    ],

];
