<?php

namespace App\Http\Requests\Notas;

use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\Seccion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Base para endpoints de planilla `(seccionId, materiaId, lapsoId)`: resuelve
 * las tres entidades antes de validar el cuerpo y responde 404 si alguna no existe.
 */
class PlanillaTargetRequest extends FormRequest
{
    private ?Seccion $seccionTarget = null;

    private ?Materia $materiaTarget = null;

    private ?Lapso $lapsoTarget = null;

    public function authorize(): bool
    {
        $this->seccionTarget = Seccion::query()
            ->with(['periodoEscolar', 'grado.planEstudio'])
            ->find((int) $this->route('seccionId'));

        if ($this->seccionTarget === null) {
            $this->noEncontrado('academico.seccion_no_encontrada');
        }

        $this->materiaTarget = Materia::find((int) $this->route('materiaId'));

        if ($this->materiaTarget === null) {
            $this->noEncontrado('academico.materia_no_encontrada');
        }

        $this->lapsoTarget = Lapso::find((int) $this->route('lapsoId'));

        if ($this->lapsoTarget === null) {
            $this->noEncontrado('academico.lapso_no_encontrado');
        }

        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [];
    }

    public function seccion(): Seccion
    {
        return $this->seccionTarget;
    }

    public function materia(): Materia
    {
        return $this->materiaTarget;
    }

    public function lapso(): Lapso
    {
        return $this->lapsoTarget;
    }

    private function noEncontrado(string $msg): never
    {
        throw new HttpResponseException(response()->json([
            'status' => 404,
            'msg' => __($msg),
        ], 404));
    }
}
