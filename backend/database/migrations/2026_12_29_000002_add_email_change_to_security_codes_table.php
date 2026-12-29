<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Amplía `security_codes.type` a string para admitir `email_change` y
     * añade `target_email` para almacenar el nuevo correo pendiente de
     * verificación. Compatible con SQLite y MariaDB.
     */
    public function up(): void
    {
        Schema::table('security_codes', function (Blueprint $table) {
            $table->string('type', 32)->change();
            $table->string('target_email', 255)->nullable()->after('type');
        });
    }

    public function down(): void
    {
        Schema::table('security_codes', function (Blueprint $table) {
            $table->dropColumn('target_email');
        });
    }
};
