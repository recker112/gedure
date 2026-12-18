<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notas_lapso', function (Blueprint $table) {
            $table->id();
            $table->foreignId('inscripcion_id')->constrained('inscripciones')->restrictOnDelete();
            $table->foreignId('materia_id')->constrained('materias')->restrictOnDelete();
            $table->foreignId('lapso_id')->constrained('lapsos')->restrictOnDelete();
            $table->unsignedTinyInteger('nota_numerica')->nullable();
            $table->string('nota_literal', 1)->nullable();
            $table->text('descripcion')->nullable();
            $table->string('origen', 20)->default('directa');
            $table->foreignId('cargada_por')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['inscripcion_id', 'materia_id', 'lapso_id'], 'notas_lapso_unica');
            $table->index(['lapso_id', 'materia_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notas_lapso');
    }
};
