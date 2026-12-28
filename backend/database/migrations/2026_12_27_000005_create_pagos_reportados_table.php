<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pagos_reportados', function (Blueprint $table) {
            $table->id();
            $table->foreignId('representante_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('cuenta_bancaria_id')->constrained('cuentas_bancarias')->restrictOnDelete();
            $table->string('metodo', 20);
            $table->string('banco_origen_codigo', 4)->nullable();
            $table->string('banco_origen_nombre', 120)->nullable();
            $table->string('referencia', 80);
            $table->string('referencia_normalizada', 80);
            $table->unsignedBigInteger('monto_ves_centavos');
            $table->date('fecha_pago');
            $table->string('telefono_origen', 20)->nullable();
            $table->string('cedula_titular_origen', 20)->nullable();
            $table->string('observacion_representante', 255)->nullable();
            $table->boolean('auto_aplicar_deudas')->default(false);
            $table->string('comprobante_ruta', 255)->nullable();
            $table->string('comprobante_nombre', 255)->nullable();
            $table->string('comprobante_mime', 60)->nullable();
            $table->string('estado', 20);
            $table->string('tipo_verificacion', 20)->nullable();
            $table->foreignId('movimiento_bancario_id')->nullable()->unique()->constrained('movimientos_bancarios')->restrictOnDelete();
            $table->foreignId('monedero_movimiento_id')->nullable()->constrained('monedero_movimientos')->restrictOnDelete();
            $table->unsignedBigInteger('tasa_bcv_x10000')->nullable();
            $table->unsignedBigInteger('monto_usd_acreditado_centavos')->nullable();
            $table->string('motivo_revision', 255)->nullable();
            $table->string('motivo_rechazo', 255)->nullable();
            $table->foreignId('verificado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verificado_at')->nullable();
            $table->timestamps();

            $table->index(['representante_id', 'estado', 'fecha_pago'], 'pagos_rep_estado_fecha_idx');
            $table->index(['estado', 'cuenta_bancaria_id', 'fecha_pago'], 'pagos_estado_cta_fecha_idx');
            $table->index(['cuenta_bancaria_id', 'monto_ves_centavos', 'fecha_pago'], 'pagos_cta_monto_fecha_idx');
            $table->index('referencia_normalizada', 'pagos_ref_norm_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pagos_reportados');
    }
};
