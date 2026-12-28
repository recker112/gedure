<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('noticia_imagenes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('noticia_id')->constrained('noticias')->cascadeOnDelete();
            $table->string('ruta', 255);
            $table->string('pie', 180)->nullable();
            $table->unsignedTinyInteger('orden')->default(0);
            $table->timestamps();

            $table->index(['noticia_id', 'orden'], 'noticia_imagenes_orden_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('noticia_imagenes');
    }
};
