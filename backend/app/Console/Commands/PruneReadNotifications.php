<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Notifications\DatabaseNotification;

/**
 * Purga las notificaciones persistentes ya leídas cuya fecha de lectura supera
 * la antigüedad indicada (por defecto 180 días). Las no leídas nunca se borran.
 */
#[Signature('notifications:prune-read {--days=180 : Antigüedad mínima en días de las notificaciones leídas}')]
#[Description('Borra las notificaciones leídas más antiguas que la ventana configurada')]
class PruneReadNotifications extends Command
{
    public function handle(): int
    {
        $days = max(1, (int) $this->option('days'));

        $deleted = DatabaseNotification::query()
            ->whereNotNull('read_at')
            ->where('read_at', '<=', now()->subDays($days))
            ->delete();

        $this->info("Notificaciones leídas borradas: {$deleted}");

        return self::SUCCESS;
    }
}
