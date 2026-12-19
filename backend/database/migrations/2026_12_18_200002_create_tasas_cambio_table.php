<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tasas_cambio', function (Blueprint $table) {
            $table->id();
            $table->string('moneda_origen', 3)->default('USD');
            $table->unsignedBigInteger('tasa_x10000');
            $table->date('fecha_valor');
            $table->string('origen', 20)->default('bcv_auto');
            $table->foreignId('registrada_por')->nullable()->constrained('users')->nullOnDelete();
            $table->string('observacion', 255)->nullable();
            $table->timestamps();

            $table->unique(['moneda_origen', 'fecha_valor']);
            $table->index(['moneda_origen', 'fecha_valor']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasas_cambio');
    }
};
