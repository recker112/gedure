<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inscripciones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('periodo_escolar_id')->constrained('periodos_escolares')->restrictOnDelete();
            $table->foreignId('seccion_id')->constrained('secciones')->restrictOnDelete();
            $table->foreignId('estudiante_id')->constrained('estudiantes')->restrictOnDelete();
            $table->unsignedSmallInteger('numero_lista')->nullable();
            $table->string('estado', 20)->default('activa');
            $table->date('fecha_inscripcion');
            $table->foreignId('inscrito_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('retirado_at')->nullable();
            $table->string('observaciones', 255)->nullable();
            $table->timestamps();

            $table->unique(['estudiante_id', 'periodo_escolar_id']);
            $table->index(['seccion_id', 'estado']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inscripciones');
    }
};
