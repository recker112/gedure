<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** @var list<array{tabla: string, columna: string}> */
    private const COLUMNAS = [
        ['tabla' => 'deudas', 'columna' => 'creada_por'],
        ['tabla' => 'monedero_movimientos', 'columna' => 'registrado_por'],
        ['tabla' => 'deuda_abonos', 'columna' => 'registrado_por'],
    ];

    public function up(): void
    {
        foreach (self::COLUMNAS as ['tabla' => $tabla, 'columna' => $columna]) {
            Schema::table($tabla, function (Blueprint $table) use ($columna) {
                $table->dropForeign([$columna]);
            });

            Schema::table($tabla, function (Blueprint $table) use ($columna) {
                $table->foreignId($columna)->nullable()->change();
                $table->foreign($columna)->references('id')->on('users')->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        foreach (self::COLUMNAS as ['tabla' => $tabla, 'columna' => $columna]) {
            Schema::table($tabla, function (Blueprint $table) use ($columna) {
                $table->dropForeign([$columna]);
            });

            Schema::table($tabla, function (Blueprint $table) use ($columna) {
                $table->foreignId($columna)->nullable(false)->change();
                $table->foreign($columna)->references('id')->on('users')->restrictOnDelete();
            });
        }
    }
};
