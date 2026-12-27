<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('movimientos_bancarios', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cuenta_bancaria_id')->constrained('cuentas_bancarias')->restrictOnDelete();
            $table->foreignId('conciliacion_id')->constrained('conciliaciones_bancarias')->restrictOnDelete();
            $table->date('fecha_movimiento');
            $table->string('referencia', 80);
            $table->string('referencia_normalizada', 80);
            $table->string('referencia_secundaria', 80)->nullable();
            $table->string('referencia_secundaria_normalizada', 80)->nullable();
            $table->string('banco_origen_codigo', 4)->nullable();
            $table->unsignedBigInteger('monto_ves_centavos');
            $table->string('descripcion', 255)->nullable();
            $table->string('hash_deduplicacion', 64)->unique();
            $table->string('estado', 20);
            $table->string('motivo_ignorado', 255)->nullable();
            $table->timestamps();

            $table->index(['cuenta_bancaria_id', 'estado', 'fecha_movimiento'], 'mov_banc_cta_estado_fecha_idx');
            $table->index(['cuenta_bancaria_id', 'monto_ves_centavos', 'fecha_movimiento'], 'mov_banc_cta_monto_fecha_idx');
            $table->index('referencia_normalizada', 'mov_banc_ref_norm_idx');
            $table->index('referencia_secundaria_normalizada', 'mov_banc_ref_sec_norm_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('movimientos_bancarios');
    }
};
