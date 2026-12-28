<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('configuracion_finanzas', function (Blueprint $table) {
            $table->boolean('auto_aplicar_pagos_verificados')->default(false)->after('permitir_transferencia_monedero');
            $table->unsignedTinyInteger('conciliacion_ventana_dias')->default(1)->after('auto_aplicar_pagos_verificados');
            $table->unsignedTinyInteger('conciliacion_digitos_referencia')->default(6)->after('conciliacion_ventana_dias');
        });
    }

    public function down(): void
    {
        Schema::table('configuracion_finanzas', function (Blueprint $table) {
            $table->dropColumn([
                'auto_aplicar_pagos_verificados',
                'conciliacion_ventana_dias',
                'conciliacion_digitos_referencia',
            ]);
        });
    }
};
