<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notas_historial', function (Blueprint $table) {
            $table->id();
            $table->string('entidad_tipo', 40);
            $table->unsignedBigInteger('entidad_id');
            $table->foreignId('inscripcion_id')->constrained('inscripciones')->restrictOnDelete();
            $table->foreignId('materia_id')->nullable()->constrained('materias')->restrictOnDelete();
            $table->foreignId('lapso_id')->nullable()->constrained('lapsos')->restrictOnDelete();
            $table->string('accion', 20);
            $table->json('valor_anterior')->nullable();
            $table->json('valor_nuevo');
            $table->string('motivo', 255)->nullable();
            $table->foreignId('actor_id')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['entidad_tipo', 'entidad_id']);
            $table->index(['inscripcion_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notas_historial');
    }
};
