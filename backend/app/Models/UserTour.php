<?php

namespace App\Models;

use App\Enums\TourStatus;
use Database\Factories\UserTourFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Guía (tour) vista por una persona: una fila por `(user_id, tour_key)` con
 * la última versión vista y cómo terminó. El backend no conoce el catálogo.
 */
#[Table('user_tours')]
#[Fillable(['user_id', 'tour_key', 'version', 'status'])]
class UserTour extends Model
{
    /** @use HasFactory<UserTourFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'version' => 'integer',
            'status' => TourStatus::class,
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
