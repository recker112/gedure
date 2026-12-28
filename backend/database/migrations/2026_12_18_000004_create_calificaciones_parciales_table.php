<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('calificaciones_parciales', function (Blueprint $table) {
            $table->id();
            $table->foreignId('evaluacion_parcial_id')->constrained('evaluaciones_parciales')->cascadeOnDelete();
            $table->foreignId('inscripcion_id')->constrained('inscripciones')->restrictOnDelete();
            $table->decimal('nota_numerica', 5, 2);
            $table->string('observacion', 255)->nullable();
            $table->foreignId('cargada_por')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['evaluacion_parcial_id', 'inscripcion_id'], 'calif_parciales_unica');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('calificaciones_parciales');
    }
};
