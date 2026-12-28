<?php

namespace App\Services\Comunicacion;

use App\Enums\Comunicacion\EstadoComunicado;
use App\Enums\Comunicacion\TipoAudiencia;
use App\Jobs\Comunicacion\EnviarComunicado;
use App\Models\Comunicacion\Comunicado;
use App\Models\Comunicacion\ComunicadoLectura;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ComunicadoService
{
    public function __construct(private readonly ComunicadoAudienciaService $audiencias) {}

    /** @param  array<string, mixed>  $filtros */
    public function listarAdmin(array $filtros, int $perPage = 15): LengthAwarePaginator
    {
        $query = Comunicado::query()
            ->with('creadoPor:id,name,username')
            ->withCount(['lecturas as leidos_count' => fn ($q) => $q->whereNotNull('leido_at')]);

        if (filled($filtros['search'] ?? null)) {
            $like = '%'.addcslashes(trim((string) $filtros['search']), '\\%_').'%';
            $query->where('titulo', 'like', $like);
        }

        if (filled($filtros['estado'] ?? null)) {
            $query->where('estado', $filtros['estado']);
        }

        if (filled($filtros['prioridad'] ?? null)) {
            $query->where('prioridad', $filtros['prioridad']);
        }

        if (filled($filtros['audiencia_tipo'] ?? null)) {
            $query->where('audiencia_tipo', $filtros['audiencia_tipo']);
        }

        return $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    /** @param  array<string, mixed>  $datos */
    public function crear(array $datos, User $actor): Comunicado
    {
        $tipo = TipoAudiencia::from($datos['audiencia_tipo']);

        $comunicado = Comunicado::create([
            'titulo' => trim((string) $datos['titulo']),
            'cuerpo' => (string) $datos['cuerpo'],
            'prioridad' => $datos['prioridad'],
            'estado' => EstadoComunicado::Borrador,
            'audiencia_tipo' => $tipo,
            'audiencia_config' => $this->normalizarConfig($tipo, $datos['audiencia_config'] ?? null),
            'enviar_correo' => (bool) ($datos['enviar_correo'] ?? false),
            'total_destinatarios' => 0,
            'enviados_count' => 0,
            'creado_por' => $actor->id,
        ]);

        return $comunicado->load('creadoPor:id,name,username')->loadCount(['lecturas as leidos_count' => fn ($q) => $q->whereNotNull('leido_at')]);
    }

    /** @param  array<string, mixed>  $datos */
    public function actualizar(Comunicado $comunicado, array $datos): Comunicado
    {
        if ($comunicado->estado !== EstadoComunicado::Borrador) {
            throw ValidationException::withMessages([
                'estado' => [__('comunicacion.comunicado_no_editable')],
            ]);
        }

        $tipo = TipoAudiencia::from($datos['audiencia_tipo']);

        $comunicado->update([
            'titulo' => trim((string) $datos['titulo']),
            'cuerpo' => (string) $datos['cuerpo'],
            'prioridad' => $datos['prioridad'],
            'audiencia_tipo' => $tipo,
            'audiencia_config' => $this->normalizarConfig($tipo, $datos['audiencia_config'] ?? null),
            'enviar_correo' => (bool) ($datos['enviar_correo'] ?? false),
        ]);

        return $comunicado->fresh(['creadoPor:id,name,username'])->loadCount(['lecturas as leidos_count' => fn ($q) => $q->whereNotNull('leido_at')]);
    }

    public function eliminar(Comunicado $comunicado): void
    {
        if (! in_array($comunicado->estado, [EstadoComunicado::Borrador, EstadoComunicado::Archivado], true)) {
            throw ValidationException::withMessages([
                'estado' => [__('comunicacion.comunicado_no_eliminable')],
            ]);
        }

        $comunicado->delete();
    }

    public function publicar(Comunicado $comunicado, User $actor): Comunicado
    {
        if ($comunicado->estado !== EstadoComunicado::Borrador) {
            throw ValidationException::withMessages([
                'estado' => [__('comunicacion.comunicado_no_publicable')],
            ]);
        }

        $total = $this->audiencias
            ->queryDestinatarios($comunicado->audiencia_tipo, $comunicado->audiencia_config)
            ->count();

        if ($total === 0) {
            throw ValidationException::withMessages([
                'audiencia' => [__('comunicacion.comunicado_sin_destinatarios')],
            ]);
        }

        return DB::transaction(function () use ($comunicado, $actor, $total) {
            $comunicado->forceFill([
                'estado' => EstadoComunicado::Enviando,
                'total_destinatarios' => $total,
                'enviados_count' => 0,
                'publicado_at' => now(),
            ])->save();

            EnviarComunicado::dispatch((int) $comunicado->id, (int) $actor->id)->afterCommit();

            return $comunicado->fresh(['creadoPor:id,name,username'])->loadCount(['lecturas as leidos_count' => fn ($q) => $q->whereNotNull('leido_at')]);
        });
    }

    public function archivar(Comunicado $comunicado): Comunicado
    {
        if ($comunicado->estado !== EstadoComunicado::Publicado) {
            throw ValidationException::withMessages([
                'estado' => [__('comunicacion.comunicado_no_archivable')],
            ]);
        }

        $comunicado->forceFill([
            'estado' => EstadoComunicado::Archivado,
        ])->save();

        return $comunicado->fresh(['creadoPor:id,name,username'])->loadCount(['lecturas as leidos_count' => fn ($q) => $q->whereNotNull('leido_at')]);
    }

    /** @param  array<string, mixed>  $filtros */
    public function listarLecturas(Comunicado $comunicado, array $filtros, int $perPage = 20): LengthAwarePaginator
    {
        $query = ComunicadoLectura::query()
            ->where('comunicado_id', $comunicado->id)
            ->with('user:id,name,username,email');

        $estado = $filtros['estado'] ?? null;
        if ($estado === 'leido') {
            $query->whereNotNull('leido_at');
        } elseif ($estado === 'pendiente') {
            $query->whereNull('leido_at');
        }

        if (filled($filtros['search'] ?? null)) {
            $like = '%'.addcslashes(trim((string) $filtros['search']), '\\%_').'%';
            $query->whereHas('user', fn ($q) => $q
                ->where('name', 'like', $like)
                ->orWhere('username', 'like', $like)
                ->orWhere('email', 'like', $like));
        }

        return $query
            ->orderByDesc('leido_at')
            ->orderBy('id')
            ->paginate($perPage);
    }

    /** @param  array<string, mixed>  $filtros */
    public function listarCartelera(User $user, array $filtros, int $perPage = 15): LengthAwarePaginator
    {
        $query = Comunicado::query()
            ->where('estado', EstadoComunicado::Publicado)
            ->whereHas('lecturas', fn ($q) => $q->where('user_id', $user->id))
            ->with([
                'creadoPor:id,name,username',
                'lecturas' => fn ($q) => $q->where('user_id', $user->id),
            ]);

        if (filled($filtros['search'] ?? null)) {
            $like = '%'.addcslashes(trim((string) $filtros['search']), '\\%_').'%';
            $query->where(fn ($q) => $q->where('titulo', 'like', $like)->orWhere('cuerpo', 'like', $like));
        }

        if (filled($filtros['prioridad'] ?? null)) {
            $query->where('prioridad', $filtros['prioridad']);
        }

        if (filter_var($filtros['solo_no_leidos'] ?? false, FILTER_VALIDATE_BOOL)) {
            $query->whereHas('lecturas', fn ($q) => $q->where('user_id', $user->id)->whereNull('leido_at'));
        }

        return $query
            ->orderByDesc('publicado_at')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    /** @return array{comunicado: Comunicado, lectura: ComunicadoLectura}|null */
    public function leerEnCartelera(int $comunicadoId, User $user): ?array
    {
        $comunicado = Comunicado::query()
            ->where('estado', EstadoComunicado::Publicado)
            ->with('creadoPor:id,name,username')
            ->find($comunicadoId);

        if ($comunicado === null) {
            return null;
        }

        $lectura = ComunicadoLectura::query()
            ->where('comunicado_id', $comunicado->id)
            ->where('user_id', $user->id)
            ->first();

        if ($lectura === null) {
            return null;
        }

        if ($lectura->leido_at === null) {
            $lectura->forceFill(['leido_at' => now()])->save();
        }

        $comunicado->setRelation('lecturas', collect([$lectura]));

        return [
            'comunicado' => $comunicado,
            'lectura' => $lectura,
        ];
    }

    /**
     * @param  array<string, mixed>|null  $config
     * @return array<string, mixed>|null
     */
    private function normalizarConfig(TipoAudiencia $tipo, ?array $config): ?array
    {
        return match ($tipo) {
            TipoAudiencia::Todos => null,
            TipoAudiencia::Roles => [
                'roles' => array_values(array_unique(array_filter(
                    (array) ($config['roles'] ?? []),
                    fn ($rol) => is_string($rol) && $rol !== '',
                ))),
            ],
            TipoAudiencia::Plan => array_filter([
                'plan_id' => isset($config['plan_id']) ? (int) $config['plan_id'] : null,
                'periodo_id' => isset($config['periodo_id']) && (int) $config['periodo_id'] > 0
                    ? (int) $config['periodo_id']
                    : null,
            ], fn ($v) => $v !== null),
            TipoAudiencia::Grado => array_filter([
                'grado_id' => isset($config['grado_id']) ? (int) $config['grado_id'] : null,
                'periodo_id' => isset($config['periodo_id']) && (int) $config['periodo_id'] > 0
                    ? (int) $config['periodo_id']
                    : null,
            ], fn ($v) => $v !== null),
            TipoAudiencia::Seccion => [
                'seccion_ids' => array_values(array_unique(array_filter(
                    array_map('intval', (array) ($config['seccion_ids'] ?? [])),
                    fn (int $id) => $id > 0,
                ))),
            ],
        };
    }
}
