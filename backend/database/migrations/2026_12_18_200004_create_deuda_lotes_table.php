<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('deuda_lotes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('periodo_escolar_id')->constrained('periodos_escolares')->restrictOnDelete();
            $table->foreignId('concepto_id')->nullable()->constrained('conceptos_cobro')->nullOnDelete();
            $table->string('origen', 20)->default('manual');
            $table->string('tipo', 20);
            $table->string('descripcion', 180);
            $table->string('mes_correspondiente', 7)->nullable();
            $table->string('moneda', 3)->default('USD');
            $table->unsignedBigInteger('monto_centavos');
            $table->date('fecha_emision');
            $table->date('fecha_vencimiento');
            $table->json('alcance');
            $table->string('estado', 20)->default('pendiente');
            $table->unsignedInteger('total_objetivo')->default(0);
            $table->unsignedInteger('creadas')->default(0);
            $table->unsignedInteger('omitidas')->default(0);
            $table->unsignedInteger('fallidas')->default(0);
            $table->json('detalle_incidencias')->nullable();
            $table->foreignId('solicitado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('completado_at')->nullable();
            $table->text('error')->nullable();
            $table->timestamps();

            $table->index(['periodo_escolar_id', 'estado']);
            $table->index(['tipo', 'mes_correspondiente']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deuda_lotes');
    }
};
