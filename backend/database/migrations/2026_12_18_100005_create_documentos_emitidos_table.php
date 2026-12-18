<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('documentos_emitidos', function (Blueprint $table) {
            $table->id();
            $table->string('tipo', 30);
            $table->foreignId('plantilla_id')->nullable()->constrained('plantillas_documento')->nullOnDelete();
            $table->foreignId('periodo_escolar_id')->nullable()->constrained('periodos_escolares')->restrictOnDelete();
            $table->foreignId('seccion_id')->nullable()->constrained('secciones')->restrictOnDelete();
            $table->foreignId('estudiante_id')->nullable()->constrained('estudiantes')->restrictOnDelete();
            $table->string('estado', 20)->default('pendiente');
            $table->string('archivo', 255)->nullable();
            $table->string('nombre_descarga', 180);
            $table->json('parametros')->nullable();
            $table->text('error')->nullable();
            $table->foreignId('emitido_por')->constrained('users')->restrictOnDelete();
            $table->timestamp('emitido_at')->nullable();
            $table->timestamps();

            $table->index(['tipo', 'created_at'], 'documentos_emitidos_tipo_fecha_idx');
            $table->index('seccion_id', 'documentos_emitidos_seccion_idx');
            $table->index('estudiante_id', 'documentos_emitidos_estudiante_idx');
            $table->index('estado', 'documentos_emitidos_estado_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('documentos_emitidos');
    }
};
