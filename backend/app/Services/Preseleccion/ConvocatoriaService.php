<?php

namespace App\Services\Preseleccion;

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Preseleccion\EstadoConvocatoria;
use App\Enums\Preseleccion\EstadoSolicitud;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Models\Preseleccion\SolicitudPreseleccion;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Gestión administrativa y ciclo de vida de convocatorias de preselección
 * (docs/fases/fase-8-preseleccion.md §2.1, §3.1–3.2, §5.2).
 */
class ConvocatoriaService
{
    /** @param  array<string, mixed>  $filtros */
    public function listar(array $filtros, int $perPage = 15): LengthAwarePaginator
    {
        $query = Convocatoria::query()
            ->with([
                'periodoEscolar:id,nombre,estado',
                'creadoPor:id,name,username',
            ])
            ->withCount([
                'solicitudes as total_solicitudes',
                'cupos as grados_activos_count' => fn ($q) => $q->where('activo', true),
                'solicitudes as pendientes_count' => fn ($q) => $q->where('estado', EstadoSolicitud::Pendiente->value),
                'solicitudes as aceptadas_count' => fn ($q) => $q->where('estado', EstadoSolicitud::Aceptada->value),
            ]);

        if (filled($filtros['estado'] ?? null)) {
            $query->where('estado', $filtros['estado']);
        }

        if (filled($filtros['periodo_escolar_id'] ?? null)) {
            $query->where('periodo_escolar_id', (int) $filtros['periodo_escolar_id']);
        }

        if (filled($filtros['search'] ?? null)) {
            $like = '%'.addcslashes(trim((string) $filtros['search']), '\\%_').'%';
            $query->where('titulo', 'like', $like);
        }

        return $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function detalle(Convocatoria $convocatoria): Convocatoria
    {
        $convocatoria->load([
            'periodoEscolar:id,nombre,estado',
            'creadoPor:id,name,username',
            'actualizadoPor:id,name,username',
            'cupos.grado.planEstudio',
        ])->loadCount([
            'solicitudes as total_solicitudes',
            'cupos as grados_activos_count' => fn ($q) => $q->where('activo', true),
            'solicitudes as pendientes_count' => fn ($q) => $q->where('estado', EstadoSolicitud::Pendiente->value),
            'solicitudes as aceptadas_count' => fn ($q) => $q->where('estado', EstadoSolicitud::Aceptada->value),
        ]);

        $conteosPorEstado = SolicitudPreseleccion::query()
            ->where('convocatoria_id', $convocatoria->id)
            ->selectRaw('estado, COUNT(*) as total')
            ->groupBy('estado')
            ->pluck('total', 'estado')
            ->all();

        $resumenEstados = [];
        foreach (EstadoSolicitud::cases() as $estado) {
            $resumenEstados[$estado->value] = (int) ($conteosPorEstado[$estado->value] ?? 0);
        }

        $aceptadasPorGrado = SolicitudPreseleccion::query()
            ->where('convocatoria_id', $convocatoria->id)
            ->where('estado', EstadoSolicitud::Aceptada->value)
            ->selectRaw('grado_id, COUNT(*) as total')
            ->groupBy('grado_id')
            ->pluck('total', 'grado_id')
            ->map(fn ($total) => (int) $total)
            ->all();

        $convocatoria->setAttribute('resumen_estados', $resumenEstados);
        $convocatoria->setAttribute('aceptadas_por_grado', $aceptadasPorGrado);

        return $convocatoria;
    }

    /** @param  array<string, mixed>  $datos */
    public function crear(array $datos, User $actor): Convocatoria
    {
        return DB::transaction(function () use ($datos, $actor) {
            $periodo = PeriodoEscolar::query()->findOrFail((int) $datos['periodo_escolar_id']);
            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('preseleccion.convocatoria_periodo_cerrado');
            }

            $convocatoria = Convocatoria::create([
                'periodo_escolar_id' => $periodo->id,
                'titulo' => trim((string) $datos['titulo']),
                'descripcion' => filled($datos['descripcion'] ?? null) ? trim((string) $datos['descripcion']) : null,
                'instrucciones' => filled($datos['instrucciones'] ?? null) ? trim((string) $datos['instrucciones']) : null,
                'estado' => EstadoConvocatoria::Borrador,
                'fecha_inicio' => $datos['fecha_inicio'] ?? null,
                'fecha_fin' => $datos['fecha_fin'] ?? null,
                'creado_por' => $actor->id,
            ]);

            $this->sincronizarCupos($convocatoria, $datos['cupos'] ?? []);

            return $this->detalle($convocatoria);
        });
    }

    /** @param  array<string, mixed>  $datos */
    public function actualizar(Convocatoria $convocatoria, array $datos, User $actor): Convocatoria
    {
        return DB::transaction(function () use ($convocatoria, $datos, $actor) {
            $convocatoria = Convocatoria::query()->whereKey($convocatoria->id)->lockForUpdate()->firstOrFail();

            $nuevoPeriodoId = (int) $datos['periodo_escolar_id'];
            if ($nuevoPeriodoId !== (int) $convocatoria->periodo_escolar_id) {
                if ($convocatoria->solicitudes()->withTrashed()->exists()) {
                    $this->fallar('preseleccion.convocatoria_periodo_con_solicitudes');
                }

                $nuevoPeriodo = PeriodoEscolar::query()->findOrFail($nuevoPeriodoId);
                if ($nuevoPeriodo->estado === EstadoPeriodo::Cerrado) {
                    $this->fallar('preseleccion.convocatoria_periodo_cerrado');
                }
            }

            $cupos = $datos['cupos'] ?? [];
            if ($convocatoria->estado === EstadoConvocatoria::Abierta && ! $this->tieneGradoActivo($cupos)) {
                $this->fallar('preseleccion.convocatoria_sin_grados_activos');
            }

            $convocatoria->forceFill([
                'periodo_escolar_id' => $nuevoPeriodoId,
                'titulo' => trim((string) $datos['titulo']),
                'descripcion' => filled($datos['descripcion'] ?? null) ? trim((string) $datos['descripcion']) : null,
                'instrucciones' => filled($datos['instrucciones'] ?? null) ? trim((string) $datos['instrucciones']) : null,
                'fecha_inicio' => $datos['fecha_inicio'] ?? null,
                'fecha_fin' => $datos['fecha_fin'] ?? null,
                'actualizado_por' => $actor->id,
            ])->save();

            $this->sincronizarCupos($convocatoria, $cupos);

            return $this->detalle($convocatoria);
        });
    }

    public function abrir(Convocatoria $convocatoria, User $actor): Convocatoria
    {
        return DB::transaction(function () use ($convocatoria, $actor) {
            $convocatoria = Convocatoria::query()
                ->with('periodoEscolar')
                ->whereKey($convocatoria->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($convocatoria->estado === EstadoConvocatoria::Abierta) {
                $this->fallar('preseleccion.convocatoria_ya_abierta');
            }

            if ($convocatoria->periodoEscolar->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('preseleccion.convocatoria_periodo_cerrado');
            }

            $tieneGradoActivo = $convocatoria->cupos()->where('activo', true)->exists();
            if (! $tieneGradoActivo) {
                $this->fallar('preseleccion.convocatoria_sin_grados_activos');
            }

            $otraAbierta = Convocatoria::query()
                ->where('estado', EstadoConvocatoria::Abierta->value)
                ->whereKeyNot($convocatoria->id)
                ->lockForUpdate()
                ->exists();

            if ($otraAbierta) {
                $this->fallar('preseleccion.convocatoria_otra_abierta');
            }

            $convocatoria->forceFill([
                'estado' => EstadoConvocatoria::Abierta,
                'actualizado_por' => $actor->id,
            ])->save();

            return $this->detalle($convocatoria);
        });
    }

    public function cerrar(Convocatoria $convocatoria, User $actor): Convocatoria
    {
        return DB::transaction(function () use ($convocatoria, $actor) {
            $convocatoria = Convocatoria::query()->whereKey($convocatoria->id)->lockForUpdate()->firstOrFail();

            if ($convocatoria->estado !== EstadoConvocatoria::Abierta) {
                $this->fallar('preseleccion.convocatoria_no_abierta_para_cerrar');
            }

            $convocatoria->forceFill([
                'estado' => EstadoConvocatoria::Cerrada,
                'actualizado_por' => $actor->id,
            ])->save();

            return $this->detalle($convocatoria);
        });
    }

    public function eliminar(Convocatoria $convocatoria): void
    {
        DB::transaction(function () use ($convocatoria) {
            $convocatoria = Convocatoria::query()->whereKey($convocatoria->id)->lockForUpdate()->firstOrFail();

            if ($convocatoria->estado === EstadoConvocatoria::Abierta) {
                $this->fallar('preseleccion.convocatoria_abierta_no_eliminable');
            }

            if ($convocatoria->solicitudes()->withTrashed()->exists()) {
                $this->fallar('preseleccion.convocatoria_con_solicitudes_no_eliminable');
            }

            $convocatoria->delete();
        });
    }

    /**
     * @param  list<array{grado_id: int, cupos?: int|null, activo: bool}>  $cupos
     */
    private function sincronizarCupos(Convocatoria $convocatoria, array $cupos): void
    {
        $gradoIds = [];

        foreach ($cupos as $item) {
            $gradoId = (int) $item['grado_id'];
            $gradoIds[] = $gradoId;

            ConvocatoriaCupo::query()->updateOrCreate(
                [
                    'convocatoria_id' => $convocatoria->id,
                    'grado_id' => $gradoId,
                ],
                [
                    'cupos' => $item['cupos'] ?? null,
                    'activo' => (bool) $item['activo'],
                ],
            );
        }

        if ($gradoIds === []) {
            ConvocatoriaCupo::query()->where('convocatoria_id', $convocatoria->id)->delete();

            return;
        }

        ConvocatoriaCupo::query()
            ->where('convocatoria_id', $convocatoria->id)
            ->whereNotIn('grado_id', $gradoIds)
            ->delete();
    }

    /**
     * @param  list<array{grado_id: int, cupos?: int|null, activo: bool}>  $cupos
     */
    private function tieneGradoActivo(array $cupos): bool
    {
        foreach ($cupos as $item) {
            if ((bool) ($item['activo'] ?? false)) {
                return true;
            }
        }

        return false;
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
