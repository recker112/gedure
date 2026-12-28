<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('materias_pendientes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('inscripcion_id')->constrained('inscripciones')->restrictOnDelete();
            $table->foreignId('estudiante_id')->constrained('estudiantes')->restrictOnDelete();
            $table->foreignId('materia_id')->constrained('materias')->restrictOnDelete();
            $table->foreignId('grado_origen_id')->constrained('grados')->restrictOnDelete();
            $table->string('estado', 20)->default('pendiente');
            $table->timestamp('resuelta_at')->nullable();
            $table->string('observaciones', 255)->nullable();
            $table->timestamps();

            $table->unique(['inscripcion_id', 'materia_id']);
            $table->index(['estudiante_id', 'estado']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('materias_pendientes');
    }
};
