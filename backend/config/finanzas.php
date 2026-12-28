<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Consulta de tasa oficial del BCV
    |--------------------------------------------------------------------------
    |
    | Nunca se desactiva la verificación TLS al consultar fuentes externas.
    | Si la página oficial del BCV no responde o cambia su estructura, se
    | consulta el fallback JSON HTTPS configurable por entorno.
    */
    'bcv' => [
        'timeout_segundos' => (int) env('FINANZAS_BCV_TIMEOUT', 12),
        'url_oficial' => env('FINANZAS_BCV_URL', 'https://www.bcv.org.ve/'),
        'url_fallback' => env('FINANZAS_BCV_FALLBACK_URL', 'https://rates.dolarvzla.com/bcv/current.json'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Valores por defecto de configuracion_finanzas (registro singleton id = 1)
    |--------------------------------------------------------------------------
    */
    'config_defecto' => [
        'moneda_defecto' => 'USD',
        'dia_vencimiento_mensualidad' => 5,
        'generacion_mensual_activa' => false,
        'dia_generacion_mensual' => 1,
        'meses_generacion' => null,
        'auto_cobrar_mensualidad' => true,
        'dias_gracia_mora' => 5,
        'bloquear_boletas_por_mora' => true,
        'umbral_deudas_vencidas_bloqueo' => 1,
        'bloquear_alcance' => 'estudiante',
        'mensaje_bloqueo_boleta' => null,
        'permitir_transferencia_monedero' => false,
        'auto_aplicar_pagos_verificados' => false,
        'conciliacion_ventana_dias' => 1,
        'conciliacion_digitos_referencia' => 6,
    ],
];
