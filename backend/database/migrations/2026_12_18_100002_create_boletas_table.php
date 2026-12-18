<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('boletas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('inscripcion_id')->unique()->constrained('inscripciones')->restrictOnDelete();
            $table->foreignId('seccion_id')->constrained('secciones')->restrictOnDelete();
            $table->foreignId('periodo_escolar_id')->constrained('periodos_escolares')->restrictOnDelete();
            $table->unsignedTinyInteger('lapso_hasta');
            $table->string('estado', 20)->default('borrador');
            $table->string('archivo', 255);
            $table->string('hash_datos', 64);
            $table->text('observacion')->nullable();
            $table->foreignId('generada_por')->constrained('users')->restrictOnDelete();
            $table->timestamp('generada_at');
            $table->foreignId('publicada_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('publicada_at')->nullable();
            $table->timestamps();

            $table->index(['seccion_id', 'estado'], 'boletas_seccion_estado_idx');
            $table->index(['periodo_escolar_id', 'estado'], 'boletas_periodo_estado_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('boletas');
    }
};
