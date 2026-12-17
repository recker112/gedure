<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Estudiantes del colegio (docs/fases/fase-1-usuarios.md §2.3).
 *
 * Son registros académicos sin cuenta de acceso; quienes inician sesión son sus
 * representantes (`estudiante_representante`). Sin SoftDeletes: en fase 2+ las
 * inscripciones y notas impedirán borrar por FK; aquí `DELETE` solo corrige
 * altas erróneas y lo normal es cambiar `estado` a `retirado` o `egresado`.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('estudiantes', function (Blueprint $table) {
            $table->id();
            $table->string('cedula', 15)->unique();
            $table->char('nacionalidad', 1)->default('V');
            $table->string('nombres', 100);
            $table->string('apellidos', 100);
            $table->date('fecha_nacimiento');
            $table->char('sexo', 1);
            $table->string('estado_nacimiento', 30)->nullable();
            $table->string('lugar_nacimiento', 150)->nullable();
            $table->string('lateralidad', 12)->nullable();
            $table->string('direccion', 255)->nullable();
            $table->string('sector', 20)->nullable();
            $table->string('tipo_vivienda', 20)->nullable();
            $table->string('zona', 10)->nullable();
            $table->string('condicion_vivienda', 20)->nullable();
            $table->boolean('becado')->nullable();
            $table->boolean('alojado')->nullable();
            $table->string('estado', 20)->default('activo')->index();
            $table->text('observaciones')->nullable();
            $table->timestamps();

            $table->index(['apellidos', 'nombres']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estudiantes');
    }
};
