<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('configuracion_plantel', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 160);
            $table->string('nombre_corto', 80);
            $table->string('codigo_dea', 30)->nullable();
            $table->string('rif', 25)->nullable();
            $table->string('dependencia', 40)->default('Privada');
            $table->string('entidad_federal', 80)->nullable();
            $table->string('municipio', 80)->nullable();
            $table->string('parroquia', 80)->nullable();
            $table->string('ciudad', 80)->nullable();
            $table->string('zona_educativa', 120)->nullable();
            $table->string('direccion', 255)->nullable();
            $table->string('telefono', 40)->nullable();
            $table->string('correo', 120)->nullable();
            $table->string('director_nombre', 120)->nullable();
            $table->string('director_cedula', 25)->nullable();
            $table->string('coordinador_evaluacion_nombre', 120)->nullable();
            $table->string('coordinador_evaluacion_cedula', 25)->nullable();
            $table->string('escudo_archivo', 255)->nullable();
            $table->foreignId('actualizada_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('configuracion_plantel');
    }
};
