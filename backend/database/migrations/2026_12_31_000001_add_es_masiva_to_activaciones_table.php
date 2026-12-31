<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('activaciones', function (Blueprint $table) {
            $table->boolean('es_masiva')->default(false)->after('enviada_por');
        });
    }

    public function down(): void
    {
        Schema::table('activaciones', function (Blueprint $table) {
            $table->dropColumn('es_masiva');
        });
    }
};
