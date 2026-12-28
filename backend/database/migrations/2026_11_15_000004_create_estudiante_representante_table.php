<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Vínculo N:M entre estudiantes y sus representantes (`users` con rol
 * `representante`), docs/fases/fase-1-usuarios.md §2.4.
 *
 * Lleva PK propia (`id`) para facilitar la bitácora y futuros FK (p. ej.
 * deudas en fase 5). `principal` (como mucho uno por estudiante) lo garantiza
 * `RepresentacionService` bajo `lockForUpdate`.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('estudiante_representante', function (Blueprint $table) {
            $table->id();
            $table->foreignId('estudiante_id')->constrained('estudiantes')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('parentesco', 20);
            $table->boolean('principal')->default(false);
            $table->timestamps();

            $table->unique(['estudiante_id', 'user_id']);
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estudiante_representante');
    }
};
