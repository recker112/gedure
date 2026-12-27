<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conciliaciones_bancarias', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cuenta_bancaria_id')->constrained('cuentas_bancarias')->restrictOnDelete();
            $table->string('formato', 30);
            $table->string('archivo_nombre', 255);
            $table->string('archivo_ruta', 255);
            $table->string('archivo_hash', 64);
            $table->string('estado', 20);
            $table->unsignedInteger('total_filas')->default(0);
            $table->unsignedInteger('movimientos_nuevos')->default(0);
            $table->unsignedInteger('movimientos_duplicados')->default(0);
            $table->unsignedInteger('pagos_conciliados')->default(0);
            $table->unsignedInteger('pagos_ambiguos')->default(0);
            $table->unsignedInteger('filas_invalidas')->default(0);
            $table->json('detalle_incidencias')->nullable();
            $table->foreignId('subido_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('completado_at')->nullable();
            $table->text('error')->nullable();
            $table->timestamps();

            $table->index(['cuenta_bancaria_id', 'created_at']);
            $table->index('archivo_hash');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('conciliaciones_bancarias');
    }
};
