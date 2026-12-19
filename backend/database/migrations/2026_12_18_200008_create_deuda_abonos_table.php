<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deuda_abonos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('deuda_id')->constrained('deudas')->restrictOnDelete();
            $table->foreignId('monedero_movimiento_id')->nullable()->constrained('monedero_movimientos')->restrictOnDelete();
            $table->string('origen', 20);
            $table->unsignedBigInteger('monto_deuda_centavos');
            $table->string('moneda_recibida', 3);
            $table->unsignedBigInteger('monto_recibido_centavos');
            $table->unsignedBigInteger('tasa_bcv_x10000')->nullable();
            $table->string('referencia', 80)->nullable();
            $table->string('observacion', 255)->nullable();
            $table->foreignId('registrado_por')->constrained('users')->restrictOnDelete();
            $table->timestamp('anulado_at')->nullable();
            $table->foreignId('anulado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['deuda_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deuda_abonos');
    }
};
