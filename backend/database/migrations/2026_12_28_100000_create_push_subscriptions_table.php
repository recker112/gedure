<?php

use App\Models\Auth\PushSubscription;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $connection = config('webpush.database_connection');
        $tableName = (string) config('webpush.table_name', 'push_subscriptions');

        Schema::connection($connection)->create($tableName, function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->morphs('subscribable', 'push_subscriptions_subscribable_morph_idx');
            $table->foreignId('personal_access_token_id')
                ->nullable()
                ->index();
            $table->string('endpoint', PushSubscription::ENDPOINT_MAX_LENGTH)
                ->charset('ascii')
                ->unique();
            $table->string('public_key')->nullable();
            $table->string('auth_token')->nullable();
            $table->string('content_encoding')->nullable();
            $table->timestamps();

            $table->foreign('personal_access_token_id')
                ->references('id')
                ->on('personal_access_tokens')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        $connection = config('webpush.database_connection');
        $tableName = (string) config('webpush.table_name', 'push_subscriptions');

        Schema::connection($connection)->dropIfExists($tableName);
    }
};
