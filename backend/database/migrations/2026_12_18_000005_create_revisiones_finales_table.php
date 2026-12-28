<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('revisiones_finales', function (Blueprint $table) {
            $table->id();
            $table->foreignId('inscripcion_id')->constrained('inscripciones')->restrictOnDelete();
            $table->foreignId('materia_id')->constrained('materias')->restrictOnDelete();
            $table->unsignedTinyInteger('forma');
            $table->unsignedTinyInteger('nota_numerica');
            $table->date('fecha')->nullable();
            $table->string('observaciones', 255)->nullable();
            $table->foreignId('registrada_por')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['inscripcion_id', 'materia_id', 'forma'], 'revisiones_finales_unica');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('revisiones_finales');
    }
};
