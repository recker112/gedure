<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('monedero_movimientos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('monedero_id')->constrained('monederos')->restrictOnDelete();
            $table->string('tipo', 30);
            $table->string('direccion', 10);
            $table->unsignedBigInteger('monto_centavos');
            $table->unsignedBigInteger('saldo_anterior_centavos');
            $table->unsignedBigInteger('saldo_posterior_centavos');
            $table->string('moneda_recibida', 3)->nullable();
            $table->unsignedBigInteger('monto_recibido_centavos')->nullable();
            $table->unsignedBigInteger('tasa_bcv_x10000')->nullable();
            $table->foreignId('deuda_id')->nullable()->constrained('deudas')->nullOnDelete();
            $table->foreignId('transferencia_par_id')->nullable()->constrained('monedero_movimientos')->nullOnDelete();
            $table->foreignId('contraparte_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('referencia', 80)->nullable();
            $table->string('descripcion', 255);
            $table->foreignId('registrado_por')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['monedero_id', 'created_at']);
            $table->index(['monedero_id', 'tipo']);
            $table->index('deuda_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('monedero_movimientos');
    }
};
