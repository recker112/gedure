<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('evaluaciones_parciales', function (Blueprint $table) {
            $table->id();
            $table->foreignId('seccion_id')->constrained('secciones')->restrictOnDelete();
            $table->foreignId('materia_id')->constrained('materias')->restrictOnDelete();
            $table->foreignId('lapso_id')->constrained('lapsos')->restrictOnDelete();
            $table->string('titulo', 100);
            $table->date('fecha')->nullable();
            $table->unsignedTinyInteger('porcentaje');
            $table->unsignedSmallInteger('orden')->default(1);
            $table->foreignId('creada_por')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->index(['seccion_id', 'materia_id', 'lapso_id', 'orden'], 'eval_parciales_planilla_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evaluaciones_parciales');
    }
};
