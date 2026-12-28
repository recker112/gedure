<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('noticias', function (Blueprint $table) {
            $table->id();
            $table->string('titulo', 180);
            $table->string('slug', 200)->unique();
            $table->string('categoria', 30);
            $table->string('visibilidad', 20);
            $table->string('estado', 20)->default('borrador');
            $table->string('extracto', 320);
            $table->text('contenido');
            $table->string('portada_ruta', 255)->nullable();
            $table->boolean('destacada')->default(false);
            $table->timestamp('publicada_at')->nullable();
            $table->foreignId('creado_por')->constrained('users')->restrictOnDelete();
            $table->foreignId('actualizado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['visibilidad', 'estado', 'publicada_at'], 'noticias_publicacion_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('noticias');
    }
};
