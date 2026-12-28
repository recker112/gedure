<?php

namespace App\Http\Requests\Cuenta;

use App\Support\NotificationPreferences;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateNotificacionesPreferenciasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'preferences' => ['required', 'array', 'min:1'],
            'preferences.*' => ['required', 'boolean'],
        ];
    }

    /** @return array<int, callable(Validator): void> */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $prefs = $this->input('preferences');
                if (! is_array($prefs)) {
                    return;
                }

                $validos = NotificationPreferences::tiposConfigurables();
                foreach (array_keys($prefs) as $clave) {
                    if (! is_string($clave) || ! in_array($clave, $validos, true)) {
                        $validator->errors()->add(
                            "preferences.{$clave}",
                            'La preferencia de notificación indicada no es válida.',
                        );
                    }
                }
            },
        ];
    }
}
