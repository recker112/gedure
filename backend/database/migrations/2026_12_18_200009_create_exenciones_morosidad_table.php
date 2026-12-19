<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exenciones_morosidad', function (Blueprint $table) {
            $table->id();
            $table->foreignId('estudiante_id')->constrained('estudiantes')->restrictOnDelete();
            $table->date('hasta_fecha')->nullable();
            $table->string('motivo', 255);
            $table->foreignId('otorgada_por')->constrained('users')->restrictOnDelete();
            $table->foreignId('revocada_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('revocada_at')->nullable();
            $table->timestamps();

            $table->index(['estudiante_id', 'revocada_at', 'hasta_fecha']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exenciones_morosidad');
    }
};
