<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('importaciones', function (Blueprint $table) {
            $table->id();
            $table->string('tipo', 30);
            $table->string('estado', 20)->index();
            $table->string('archivo')->nullable();
            $table->string('nombre_original');
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->json('opciones')->nullable();
            $table->json('resumen')->nullable();
            $table->text('error')->nullable();
            $table->timestamp('validada_at')->nullable();
            $table->timestamp('aplicada_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('importaciones');
    }
};
