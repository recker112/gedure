<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('evaluaciones_pendientes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('materia_pendiente_id')->constrained('materias_pendientes')->restrictOnDelete();
            $table->unsignedTinyInteger('momento');
            $table->unsignedTinyInteger('nota_numerica');
            $table->date('fecha')->nullable();
            $table->string('observaciones', 255)->nullable();
            $table->foreignId('registrada_por')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->unique(['materia_pendiente_id', 'momento'], 'eval_pendientes_momento_unico');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evaluaciones_pendientes');
    }
};
