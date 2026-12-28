<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('boleta_lotes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('seccion_id')->constrained('secciones')->restrictOnDelete();
            $table->foreignId('periodo_escolar_id')->constrained('periodos_escolares')->restrictOnDelete();
            $table->unsignedTinyInteger('lapso_hasta');
            $table->string('estado', 20)->default('pendiente');
            $table->boolean('publicar_al_terminar')->default(false);
            $table->text('observacion')->nullable();
            $table->unsignedSmallInteger('total')->default(0);
            $table->unsignedSmallInteger('procesadas')->default(0);
            $table->unsignedSmallInteger('fallidas')->default(0);
            $table->text('error')->nullable();
            $table->foreignId('solicitado_por')->constrained('users')->restrictOnDelete();
            $table->timestamp('completado_at')->nullable();
            $table->timestamps();

            $table->index(['seccion_id', 'created_at'], 'boleta_lotes_seccion_fecha_idx');
            $table->index(['periodo_escolar_id', 'estado'], 'boleta_lotes_periodo_estado_idx');
            $table->index('estado', 'boleta_lotes_estado_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('boleta_lotes');
    }
};
