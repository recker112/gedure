<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reportes_soporte', function (Blueprint $table) {
            $table->id();
            $table->string('codigo', 20)->unique();
            $table->string('origen', 20);
            $table->string('categoria', 20);
            $table->string('asunto', 120);
            $table->text('mensaje');
            $table->string('ruta_origen', 255)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('nombre_contacto', 120)->nullable();
            $table->string('email_contacto', 150)->nullable();
            $table->string('telefono_contacto', 30)->nullable();
            $table->string('estado', 20)->default('abierto');
            $table->text('respuesta')->nullable();
            $table->foreignId('atendido_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('respondido_at')->nullable();
            $table->timestamps();

            $table->index(['origen', 'estado'], 'reportes_soporte_origen_idx');
            $table->index(['user_id', 'created_at'], 'reportes_soporte_user_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reportes_soporte');
    }
};
