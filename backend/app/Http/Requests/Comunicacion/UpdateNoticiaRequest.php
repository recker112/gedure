<?php

namespace App\Http\Requests\Comunicacion;

use App\Enums\Comunicacion\CategoriaNoticia;
use App\Enums\Comunicacion\VisibilidadNoticia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateNoticiaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'titulo' => ['sometimes', 'string', 'max:180'],
            'slug' => ['sometimes', 'nullable', 'string', 'max:200'],
            'categoria' => ['sometimes', Rule::enum(CategoriaNoticia::class)],
            'visibilidad' => ['sometimes', Rule::enum(VisibilidadNoticia::class)],
            'extracto' => ['sometimes', 'string', 'max:320'],
            'contenido' => ['sometimes', 'string', 'max:50000'],
            'destacada' => ['sometimes', 'boolean'],
        ];
    }
}
