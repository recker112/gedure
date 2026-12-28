<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lapsos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('periodo_escolar_id')->constrained('periodos_escolares')->cascadeOnDelete();
            $table->unsignedTinyInteger('numero');
            $table->string('nombre', 40);
            $table->date('fecha_inicio');
            $table->date('fecha_fin');
            $table->string('estado', 20)->default('pendiente');
            $table->boolean('carga_abierta')->default(false);
            $table->timestamp('activado_at')->nullable();
            $table->timestamp('cerrado_at')->nullable();
            $table->foreignId('cerrado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['periodo_escolar_id', 'numero']);
            $table->index(['periodo_escolar_id', 'estado']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lapsos');
    }
};
