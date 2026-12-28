<?php

namespace Database\Factories;

use App\Enums\TourStatus;
use App\Models\User;
use App\Models\UserTour;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<UserTour>
 */
class UserTourFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'tour_key' => $this->faker->unique()->slug(2),
            'version' => 1,
            'status' => TourStatus::Completed,
        ];
    }

    public function dismissed(): static
    {
        return $this->state(['status' => TourStatus::Dismissed]);
    }
}
