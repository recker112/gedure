<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comunicados', function (Blueprint $table) {
            $table->id();
            $table->string('titulo', 180);
            $table->text('cuerpo');
            $table->string('prioridad', 20)->default('normal');
            $table->string('estado', 20)->default('borrador');
            $table->string('audiencia_tipo', 20);
            $table->json('audiencia_config')->nullable();
            $table->boolean('enviar_correo')->default(false);
            $table->unsignedInteger('total_destinatarios')->default(0);
            $table->unsignedInteger('enviados_count')->default(0);
            $table->timestamp('publicado_at')->nullable();
            $table->foreignId('creado_por')->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['estado', 'publicado_at'], 'comunicados_estado_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comunicados');
    }
};
