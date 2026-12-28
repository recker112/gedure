<?php

namespace App\Http\Requests\Auth;

use App\Models\Auth\PushSubscription;
use Illuminate\Foundation\Http\FormRequest;

class DestroyWebpushRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'endpoint' => ['required', 'string', 'max:'.PushSubscription::ENDPOINT_MAX_LENGTH],
        ];
    }
}
