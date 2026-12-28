<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('secciones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('periodo_escolar_id')->constrained('periodos_escolares')->restrictOnDelete();
            $table->foreignId('grado_id')->constrained('grados')->restrictOnDelete();
            $table->string('letra', 10);
            $table->string('codigo', 30)->nullable();
            $table->unsignedSmallInteger('capacidad')->nullable();
            $table->foreignId('docente_guia_id')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('activa')->default(true)->index();
            $table->timestamps();

            $table->unique(['periodo_escolar_id', 'grado_id', 'letra']);
            $table->unique(['periodo_escolar_id', 'codigo']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('secciones');
    }
};
