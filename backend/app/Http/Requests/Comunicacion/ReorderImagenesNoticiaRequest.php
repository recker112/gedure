<?php

namespace App\Http\Requests\Comunicacion;

use App\Services\Comunicacion\NoticiaService;
use Illuminate\Foundation\Http\FormRequest;

class ReorderImagenesNoticiaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'imagenes' => ['required', 'array', 'min:1', 'max:'.NoticiaService::MAX_GALERIA],
            'imagenes.*.id' => ['required', 'integer'],
            'imagenes.*.orden' => ['required', 'integer', 'min:0', 'max:100'],
            'imagenes.*.pie' => ['nullable', 'string', 'max:180'],
        ];
    }
}
