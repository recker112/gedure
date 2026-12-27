<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\AlcanceBloqueo;
use App\Enums\Finanzas\Moneda;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Configuración global del módulo financiero (`configuracion_finanzas`,
 * docs/fases/fase-5-finanzas.md §3.1). Registro singleton (`id = 1`).
 */
#[Table('configuracion_finanzas')]
#[Fillable([
    'moneda_defecto',
    'dia_vencimiento_mensualidad',
    'generacion_mensual_activa',
    'dia_generacion_mensual',
    'meses_generacion',
    'auto_cobrar_mensualidad',
    'dias_gracia_mora',
    'bloquear_boletas_por_mora',
    'umbral_deudas_vencidas_bloqueo',
    'bloquear_alcance',
    'mensaje_bloqueo_boleta',
    'permitir_transferencia_monedero',
    'auto_aplicar_pagos_verificados',
    'conciliacion_ventana_dias',
    'conciliacion_digitos_referencia',
    'actualizada_por',
])]
class ConfiguracionFinanzas extends Model
{
    public const SINGLETON_ID = 1;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'moneda_defecto' => Moneda::class,
            'dia_vencimiento_mensualidad' => 'integer',
            'generacion_mensual_activa' => 'boolean',
            'dia_generacion_mensual' => 'integer',
            'meses_generacion' => 'array',
            'auto_cobrar_mensualidad' => 'boolean',
            'dias_gracia_mora' => 'integer',
            'bloquear_boletas_por_mora' => 'boolean',
            'umbral_deudas_vencidas_bloqueo' => 'integer',
            'bloquear_alcance' => AlcanceBloqueo::class,
            'permitir_transferencia_monedero' => 'boolean',
            'auto_aplicar_pagos_verificados' => 'boolean',
            'conciliacion_ventana_dias' => 'integer',
            'conciliacion_digitos_referencia' => 'integer',
        ];
    }

    /**
     * Devuelve el registro singleton creándolo de forma idempotente con los
     * defaults de `config/finanzas.php` si aún no existe.
     */
    public static function actual(): self
    {
        $defecto = (array) config('finanzas.config_defecto', []);

        return static::query()->firstOrCreate(
            ['id' => self::SINGLETON_ID],
            [
                'moneda_defecto' => $defecto['moneda_defecto'] ?? Moneda::Usd->value,
                'dia_vencimiento_mensualidad' => (int) ($defecto['dia_vencimiento_mensualidad'] ?? 5),
                'generacion_mensual_activa' => (bool) ($defecto['generacion_mensual_activa'] ?? false),
                'dia_generacion_mensual' => (int) ($defecto['dia_generacion_mensual'] ?? 1),
                'meses_generacion' => $defecto['meses_generacion'] ?? null,
                'auto_cobrar_mensualidad' => (bool) ($defecto['auto_cobrar_mensualidad'] ?? true),
                'dias_gracia_mora' => (int) ($defecto['dias_gracia_mora'] ?? 5),
                'bloquear_boletas_por_mora' => (bool) ($defecto['bloquear_boletas_por_mora'] ?? true),
                'umbral_deudas_vencidas_bloqueo' => (int) ($defecto['umbral_deudas_vencidas_bloqueo'] ?? 1),
                'bloquear_alcance' => $defecto['bloquear_alcance'] ?? AlcanceBloqueo::Estudiante->value,
                'mensaje_bloqueo_boleta' => $defecto['mensaje_bloqueo_boleta'] ?? null,
                'permitir_transferencia_monedero' => (bool) ($defecto['permitir_transferencia_monedero'] ?? false),
                'auto_aplicar_pagos_verificados' => (bool) ($defecto['auto_aplicar_pagos_verificados'] ?? false),
                'conciliacion_ventana_dias' => (int) ($defecto['conciliacion_ventana_dias'] ?? 1),
                'conciliacion_digitos_referencia' => (int) ($defecto['conciliacion_digitos_referencia'] ?? 6),
            ],
        );
    }

    /** @return BelongsTo<User, $this> */
    public function actualizadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actualizada_por')->withTrashed();
    }
}
