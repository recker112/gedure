<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('convocatoria_cupos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('convocatoria_id')->constrained('convocatorias_preseleccion')->cascadeOnDelete();
            $table->foreignId('grado_id')->constrained('grados')->restrictOnDelete();
            $table->unsignedSmallInteger('cupos')->nullable();
            $table->boolean('activo')->default(true);
            $table->timestamps();

            $table->unique(['convocatoria_id', 'grado_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('convocatoria_cupos');
    }
};
