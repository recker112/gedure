<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pensum_materias', function (Blueprint $table) {
            $table->id();
            $table->foreignId('grado_id')->constrained('grados')->cascadeOnDelete();
            $table->foreignId('materia_id')->constrained('materias')->restrictOnDelete();
            $table->unsignedTinyInteger('orden')->default(1);
            $table->unsignedTinyInteger('horas_semanales')->nullable();
            $table->boolean('obligatoria')->default(true);
            $table->timestamps();

            $table->unique(['grado_id', 'materia_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pensum_materias');
    }
};
