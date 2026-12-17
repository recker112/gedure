<?php

namespace App\Services\Usuarios;

use App\Enums\Role;
use App\Enums\Usuarios\EstadoFilaImportacion;
use App\Enums\Usuarios\EstadoImportacion;
use App\Enums\Usuarios\TipoImportacion;
use App\Jobs\Usuarios\AplicarImportacion;
use App\Jobs\Usuarios\ValidarImportacion;
use App\Models\User;
use App\Models\Usuarios\Importacion;
use App\Support\GrantGuard;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Orquestación de las importaciones masivas (`POST /importaciones`,
 * `POST /importaciones/{id}/confirmar`, `DELETE /importaciones/{id}`,
 * docs/fases/fase-1-usuarios.md §4.7).
 */
class ImportacionService
{
    /**
     * Guarda el archivo en disco privado `local` (`importaciones/{id}.{ext}`),
     * registra la importación en estado `validando` y encola `ValidarImportacion`.
     */
    public function subir(UploadedFile $archivo, TipoImportacion $tipo, User $actor): Importacion
    {
        $ext = strtolower($archivo->getClientOriginalExtension() ?: $archivo->extension() ?: 'xlsx');

        return DB::transaction(function () use ($archivo, $tipo, $actor, $ext) {
            $importacion = Importacion::create([
                'tipo' => $tipo,
                'estado' => EstadoImportacion::Validando,
                'archivo' => null,
                'nombre_original' => $archivo->getClientOriginalName(),
                'user_id' => $actor->id,
            ]);

            $ruta = Storage::disk('local')->putFileAs(
                'importaciones',
                $archivo,
                "{$importacion->id}.{$ext}",
            );

            $importacion->forceFill(['archivo' => $ruta])->save();

            ValidarImportacion::dispatch($importacion->id)->afterCommit();

            return $importacion;
        });
    }

    /**
     * Confirma una importación `validada` con al menos una fila válida, comprueba
     * `GrantGuard` (403 antes de encolar) para los roles que concederá y encola
     * `AplicarImportacion`.
     *
     * @param  array{actualizar_existentes?: bool, enviar_activacion?: bool}  $opciones
     */
    public function confirmar(Importacion $importacion, array $opciones, User $actor): Importacion
    {
        return DB::transaction(function () use ($importacion, $opciones, $actor) {
            $importacion = Importacion::query()->whereKey($importacion->id)->lockForUpdate()->firstOrFail();

            if ($importacion->estado !== EstadoImportacion::Validada) {
                $this->fallar('usuarios.importacion.no_confirmable');
            }

            $validas = $importacion->filas()
                ->where('estado', EstadoFilaImportacion::Valida->value)
                ->get(['datos']);

            if ($validas->isEmpty()) {
                $this->fallar('usuarios.importacion.sin_filas_validas');
            }

            $roles = $this->rolesAConceder($importacion->tipo, $validas->pluck('datos')->all());

            if (! GrantGuard::allows($actor, $roles)) {
                $this->fallar(GrantGuard::message(), 403, traducir: false);
            }

            $importacion->forceFill([
                'estado' => EstadoImportacion::Aplicando,
                'opciones' => [
                    'actualizar_existentes' => (bool) ($opciones['actualizar_existentes'] ?? false),
                    'enviar_activacion' => (bool) ($opciones['enviar_activacion'] ?? false),
                ],
            ])->save();

            AplicarImportacion::dispatch($importacion->id)->afterCommit();

            return $importacion;
        });
    }

    /**
     * Descarta una importación `validada` o `fallida` y borra el archivo del
     * disco privado.
     */
    public function descartar(Importacion $importacion): Importacion
    {
        return DB::transaction(function () use ($importacion) {
            $importacion = Importacion::query()->whereKey($importacion->id)->lockForUpdate()->firstOrFail();

            if (! in_array($importacion->estado, [EstadoImportacion::Validada, EstadoImportacion::Fallida], true)) {
                $this->fallar('usuarios.importacion.no_descartable');
            }

            $importacion->borrarArchivo();

            $importacion->forceFill([
                'estado' => EstadoImportacion::Descartada,
                'archivo' => null,
            ])->save();

            return $importacion;
        });
    }

    /**
     * Roles que concederá la importación al aplicarse (para validar con `GrantGuard`).
     *
     * @param  array<int, array<string, mixed>>  $filasDatos
     * @return list<string>
     */
    private function rolesAConceder(TipoImportacion $tipo, array $filasDatos): array
    {
        if ($tipo === TipoImportacion::RepresentantesEstudiantes) {
            return [Role::Representante->value];
        }

        $roles = [];
        foreach ($filasDatos as $datos) {
            $rol = $datos['rol'] ?? null;
            if (is_string($rol) && $rol !== '') {
                $roles[$rol] = true;
            }
        }

        return array_keys($roles);
    }

    private function fallar(string $msg, int $status = 422, bool $traducir = true): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => $traducir ? __($msg) : $msg,
        ], $status));
    }
}
