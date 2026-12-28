<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plantillas_documento', function (Blueprint $table) {
            $table->id();
            $table->string('tipo', 30);
            $table->string('ambito', 20);
            $table->string('nombre', 120);
            $table->string('descripcion', 255)->nullable();
            $table->string('archivo', 255)->nullable();
            $table->string('nombre_original', 180)->nullable();
            $table->boolean('es_personalizada')->default(false);
            $table->json('variables_detectadas')->nullable();
            $table->foreignId('actualizada_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['tipo', 'ambito'], 'plantillas_documento_tipo_ambito_uq');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('plantillas_documento');
    }
};
