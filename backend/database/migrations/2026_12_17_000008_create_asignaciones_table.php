<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('asignaciones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('seccion_id')->constrained('secciones')->restrictOnDelete();
            $table->foreignId('materia_id')->constrained('materias')->restrictOnDelete();
            $table->foreignId('profesor_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['seccion_id', 'materia_id']);
            $table->index(['profesor_id', 'seccion_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asignaciones');
    }
};
