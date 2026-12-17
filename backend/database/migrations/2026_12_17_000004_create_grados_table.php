<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('grados', function (Blueprint $table) {
            $table->id();
            $table->foreignId('plan_estudio_id')->constrained('planes_estudio')->restrictOnDelete();
            $table->unsignedTinyInteger('orden');
            $table->string('nombre', 60);
            $table->string('nombre_corto', 20);
            $table->boolean('es_egreso')->default(false);
            $table->timestamps();

            $table->unique(['plan_estudio_id', 'orden']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('grados');
    }
};
