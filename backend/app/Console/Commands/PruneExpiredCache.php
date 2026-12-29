<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Borra las entradas y bloqueos caducados de la caché en base de datos
 * (`CACHE_STORE=database`). Las claves de rate-limiting por IP y cooldowns
 * que no vuelven a leerse se acumulan si no se purgan periódicamente.
 */
#[Signature('cache:prune-expired')]
#[Description('Borra las entradas y bloqueos caducados de la caché en base de datos')]
class PruneExpiredCache extends Command
{
    public function handle(): int
    {
        $config = config('cache.stores.database', []);
        $connection = $config['connection'] ?? null;
        $table = (string) ($config['table'] ?? 'cache');
        $lockConnection = $config['lock_connection'] ?? $connection;
        $lockTable = (string) ($config['lock_table'] ?? 'cache_locks');
        $now = now()->getTimestamp();

        $deletedCache = 0;
        if (Schema::connection($connection)->hasTable($table)) {
            $deletedCache = DB::connection($connection)
                ->table($table)
                ->where('expiration', '<=', $now)
                ->delete();
        }

        $deletedLocks = 0;
        if (Schema::connection($lockConnection)->hasTable($lockTable)) {
            $deletedLocks = DB::connection($lockConnection)
                ->table($lockTable)
                ->where('expiration', '<=', $now)
                ->delete();
        }

        $this->info("Entradas de caché caducadas borradas: {$deletedCache} (bloqueos: {$deletedLocks})");

        return self::SUCCESS;
    }
}
