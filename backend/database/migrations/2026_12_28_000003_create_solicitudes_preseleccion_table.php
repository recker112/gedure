<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('solicitudes_preseleccion', function (Blueprint $table) {
            $table->id();
            $table->string('codigo', 20)->unique();
            $table->foreignId('convocatoria_id')->constrained('convocatorias_preseleccion')->restrictOnDelete();
            $table->foreignId('grado_id')->constrained('grados')->restrictOnDelete();

            // Datos del aspirante
            $table->char('aspirante_nacionalidad', 1)->default('V');
            $table->string('aspirante_cedula', 15)->nullable()->index();
            $table->string('aspirante_nombres', 100);
            $table->string('aspirante_apellidos', 100);
            $table->date('aspirante_fecha_nacimiento');
            $table->char('aspirante_sexo', 1);
            $table->string('aspirante_estado_nacimiento', 30)->nullable();
            $table->string('aspirante_lugar_nacimiento', 150)->nullable();
            $table->string('aspirante_lateralidad', 12)->nullable();
            $table->string('aspirante_direccion', 255)->nullable();
            $table->string('aspirante_sector', 20)->nullable();
            $table->string('aspirante_tipo_vivienda', 20)->nullable();
            $table->string('aspirante_zona', 10)->nullable();
            $table->string('aspirante_condicion_vivienda', 20)->nullable();
            $table->string('plantel_procedencia', 180)->nullable();
            $table->string('ultimo_grado_cursado', 80)->nullable();
            $table->text('observaciones_postulante')->nullable();

            // Datos del representante
            $table->string('representante_cedula', 15)->index();
            $table->string('representante_nombre', 255);
            $table->string('representante_email', 255)->index();
            $table->string('representante_telefono', 25);
            $table->char('representante_sexo', 1)->nullable();
            $table->string('representante_direccion', 255)->nullable();
            $table->string('parentesco', 20);

            // Revisión y resolución
            $table->string('estado', 20)->default('pendiente')->index();
            $table->timestamp('cita_at')->nullable();
            $table->string('cita_lugar', 180)->nullable();
            $table->text('cita_notas')->nullable();
            $table->text('mensaje_representante')->nullable();
            $table->text('observaciones_internas')->nullable();
            $table->foreignId('revisado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resuelta_at')->nullable();
            $table->foreignId('representante_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('estudiante_id')->nullable()->constrained('estudiantes')->nullOnDelete();
            $table->foreignId('inscripcion_id')->nullable()->constrained('inscripciones')->nullOnDelete();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['convocatoria_id', 'estado']);
            $table->index(['convocatoria_id', 'grado_id', 'estado']);
            $table->index(['representante_cedula', 'codigo']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('solicitudes_preseleccion');
    }
};
