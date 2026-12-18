<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('calificaciones_finales_primaria', function (Blueprint $table) {
            $table->id();
            $table->foreignId('inscripcion_id')->unique()->constrained('inscripciones')->restrictOnDelete();
            $table->string('nota_literal', 1);
            $table->text('apreciacion_final');
            $table->foreignId('confirmada_por')->constrained('users')->restrictOnDelete();
            $table->timestamp('confirmada_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('calificaciones_finales_primaria');
    }
};
