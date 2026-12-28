<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('importacion_filas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('importacion_id')->constrained('importaciones')->cascadeOnDelete();
            $table->unsignedInteger('numero');
            $table->json('datos');
            $table->string('estado', 20);
            $table->json('errores')->nullable();
            $table->json('resultado')->nullable();
            $table->timestamps();

            $table->index(['importacion_id', 'estado']);
            $table->index(['importacion_id', 'numero']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('importacion_filas');
    }
};
