<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cuentas_bancarias', function (Blueprint $table) {
            $table->id();
            $table->string('banco_codigo', 4);
            $table->string('banco_nombre', 120);
            $table->string('titular', 150);
            $table->string('rif_titular', 20);
            $table->string('numero_cuenta', 24)->nullable();
            $table->string('tipo_cuenta', 20)->nullable();
            $table->boolean('acepta_transferencia')->default(true);
            $table->boolean('acepta_pago_movil')->default(false);
            $table->string('pago_movil_telefono', 20)->nullable();
            $table->string('pago_movil_documento', 20)->nullable();
            $table->string('parser_formato', 30);
            $table->json('parser_config')->nullable();
            $table->boolean('activa')->default(true);
            $table->string('instrucciones', 500)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cuentas_bancarias');
    }
};
