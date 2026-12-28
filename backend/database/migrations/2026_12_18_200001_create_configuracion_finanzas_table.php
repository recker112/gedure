<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('configuracion_finanzas', function (Blueprint $table) {
            $table->id();
            $table->string('moneda_defecto', 3)->default('USD');
            $table->unsignedTinyInteger('dia_vencimiento_mensualidad')->default(5);
            $table->boolean('generacion_mensual_activa')->default(false);
            $table->unsignedTinyInteger('dia_generacion_mensual')->default(1);
            $table->json('meses_generacion')->nullable();
            $table->boolean('auto_cobrar_mensualidad')->default(true);
            $table->unsignedTinyInteger('dias_gracia_mora')->default(5);
            $table->boolean('bloquear_boletas_por_mora')->default(true);
            $table->unsignedTinyInteger('umbral_deudas_vencidas_bloqueo')->default(1);
            $table->string('bloquear_alcance', 20)->default('estudiante');
            $table->string('mensaje_bloqueo_boleta', 500)->nullable();
            $table->boolean('permitir_transferencia_monedero')->default(false);
            $table->foreignId('actualizada_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('configuracion_finanzas');
    }
};
