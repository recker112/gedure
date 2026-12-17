<?php

namespace App\Http\Requests\Usuarios\Estudiantes;

/**
 * `PATCH /estudiantes/{id}`: actualiza solo los campos enviados.
 */
class UpdateEstudianteRequest extends EstudianteTargetRequest
{
    use ReglasEstudiante;

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return $this->reglasEstudiante(ignorar: $this->target()->id, requeridos: false);
    }
}
