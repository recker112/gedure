<?php

namespace App\Http\Requests\Comunicacion;

use App\Enums\Comunicacion\CategoriaNoticia;
use App\Enums\Comunicacion\VisibilidadNoticia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreNoticiaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'titulo' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:200'],
            'categoria' => ['required', Rule::enum(CategoriaNoticia::class)],
            'visibilidad' => ['required', Rule::enum(VisibilidadNoticia::class)],
            'extracto' => ['required', 'string', 'max:320'],
            'contenido' => ['required', 'string', 'max:50000'],
            'destacada' => ['sometimes', 'boolean'],
        ];
    }
}
