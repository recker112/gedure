<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comunicado_lecturas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('comunicado_id')->constrained('comunicados')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('leido_at')->nullable();
            $table->timestamp('correo_enviado_at')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['comunicado_id', 'user_id']);
            $table->index(['user_id', 'leido_at'], 'comunicado_lecturas_user_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comunicado_lecturas');
    }
};
