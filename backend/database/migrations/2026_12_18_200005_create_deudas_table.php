<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deudas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lote_id')->nullable()->constrained('deuda_lotes')->nullOnDelete();
            $table->foreignId('concepto_id')->nullable()->constrained('conceptos_cobro')->nullOnDelete();
            $table->foreignId('periodo_escolar_id')->nullable()->constrained('periodos_escolares')->restrictOnDelete();
            $table->foreignId('estudiante_id')->nullable()->constrained('estudiantes')->restrictOnDelete();
            $table->foreignId('representante_id')->constrained('users')->restrictOnDelete();
            $table->string('tipo', 20);
            $table->string('descripcion', 180);
            $table->string('mes_correspondiente', 7)->nullable();
            $table->string('moneda', 3)->default('USD');
            $table->unsignedBigInteger('monto_original_centavos');
            $table->unsignedBigInteger('descuento_centavos')->default(0);
            $table->unsignedBigInteger('monto_centavos');
            $table->unsignedBigInteger('pagado_centavos')->default(0);
            $table->string('estado', 20)->default('pendiente');
            $table->date('fecha_emision');
            $table->date('fecha_vencimiento');
            $table->timestamp('pagada_at')->nullable();
            $table->string('motivo_ajuste', 255)->nullable();
            $table->foreignId('creada_por')->constrained('users')->restrictOnDelete();
            $table->foreignId('anulada_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('anulada_at')->nullable();
            $table->timestamps();

            $table->index(['representante_id', 'estado', 'fecha_vencimiento']);
            $table->index(['estudiante_id', 'estado', 'fecha_vencimiento']);
            $table->index(['periodo_escolar_id', 'tipo', 'mes_correspondiente']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deudas');
    }
};
