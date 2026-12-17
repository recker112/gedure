<?php

namespace App\Jobs\Usuarios;

use App\Enums\QueueName;
use App\Enums\Role;
use App\Enums\Usuarios\EstadoEstudiante;
use App\Enums\Usuarios\EstadoFilaImportacion;
use App\Enums\Usuarios\EstadoImportacion;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\TipoActividad;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Models\Usuarios\Importacion;
use App\Models\Usuarios\ImportacionFila;
use App\Models\Usuarios\Representacion;
use App\Services\Usuarios\ActivacionService;
use App\Services\Usuarios\Bitacora;
use App\Support\PermissionEvents;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

/**
 * Job de aplicación de una importación confirmada (cola `default`,
 * docs/fases/fase-1-usuarios.md §4.7): procesa las filas `valida` en trozos de
 * 100 con **una transacción por fila**. Si una fila falla, queda `fallida` con
 * su motivo y el resto continúa.
 *
 * Es idempotente por cédula: volver a subir el mismo archivo no duplica
 * cuentas, estudiantes ni vínculos. Las cuentas existentes solo actualizan sus
 * datos si `actualizar_existentes` es true; las nuevas solo encolan activación
 * (en la cola `emails`) si `enviar_activacion` es true.
 */
#[Queue(QueueName::Default)]
class AplicarImportacion implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public function __construct(public readonly int $importacionId) {}

    public function handle(Bitacora $bitacora, ActivacionService $activaciones): void
    {
        $importacion = Importacion::with('user')->find($this->importacionId);
        if ($importacion === null || $importacion->estado !== EstadoImportacion::Aplicando) {
            return;
        }

        $opciones = is_array($importacion->opciones) ? $importacion->opciones : [];
        $actualizarExistentes = (bool) ($opciones['actualizar_existentes'] ?? false);
        $enviarActivacion = (bool) ($opciones['enviar_activacion'] ?? false);
        $actor = $importacion->user;

        $contadores = [
            'aplicadas' => 0,
            'fallidas' => 0,
            'usuarios_creados' => 0,
            'usuarios_actualizados' => 0,
            'estudiantes_creados' => 0,
            'estudiantes_actualizados' => 0,
            'vinculos_creados' => 0,
        ];

        $importacion->filas()
            ->where('estado', EstadoFilaImportacion::Valida->value)
            ->orderBy('id')
            ->chunkById(100, function ($filas) use (
                $importacion,
                $actor,
                $actualizarExistentes,
                $enviarActivacion,
                $bitacora,
                $activaciones,
                &$contadores,
            ) {
                foreach ($filas as $fila) {
                    try {
                        $resultado = DB::transaction(fn () => $importacion->tipo === TipoImportacion::Personal
                            ? $this->aplicarPersonal(
                                $fila,
                                $importacion,
                                $actor,
                                $actualizarExistentes,
                                $enviarActivacion,
                                $bitacora,
                                $activaciones,
                            )
                            : $this->aplicarRepresentanteEstudiante(
                                $fila,
                                $importacion,
                                $actor,
                                $actualizarExistentes,
                                $enviarActivacion,
                                $bitacora,
                                $activaciones,
                            ));

                        $fila->forceFill([
                            'estado' => EstadoFilaImportacion::Aplicada,
                            'resultado' => $resultado,
                        ])->save();

                        $contadores['aplicadas']++;
                        if (($resultado['usuario'] ?? null) === 'creado') {
                            $contadores['usuarios_creados']++;
                        } elseif (($resultado['usuario'] ?? null) === 'actualizado') {
                            $contadores['usuarios_actualizados']++;
                        }
                        if (($resultado['estudiante'] ?? null) === 'creado') {
                            $contadores['estudiantes_creados']++;
                        } elseif (($resultado['estudiante'] ?? null) === 'actualizado') {
                            $contadores['estudiantes_actualizados']++;
                        }
                        if (($resultado['vinculo'] ?? null) === 'creado') {
                            $contadores['vinculos_creados']++;
                        }
                    } catch (Throwable $e) {
                        $mensaje = $e instanceof RuntimeException
                            ? $e->getMessage()
                            : 'No se pudo aplicar esta fila por un conflicto con los datos existentes';

                        $fila->forceFill([
                            'estado' => EstadoFilaImportacion::Fallida,
                            'errores' => ['general' => [$mensaje]],
                        ])->save();

                        $contadores['fallidas']++;
                    }
                }
            });

        $resumen = is_array($importacion->resumen) ? $importacion->resumen : [];
        $importacion->forceFill([
            'estado' => EstadoImportacion::Completada,
            'resumen' => array_merge($resumen, $contadores),
            'aplicada_at' => now(),
        ])->save();
    }

    public function failed(Throwable $e): void
    {
        $importacion = Importacion::find($this->importacionId);
        if ($importacion !== null && $importacion->estado === EstadoImportacion::Aplicando) {
            $importacion->forceFill([
                'estado' => EstadoImportacion::Fallida,
                'error' => 'Error inesperado al aplicar la importación',
            ])->save();
        }
    }

    /** @return array{usuario: string} */
    private function aplicarPersonal(
        ImportacionFila $fila,
        Importacion $importacion,
        ?User $actor,
        bool $actualizarExistentes,
        bool $enviarActivacion,
        Bitacora $bitacora,
        ActivacionService $activaciones,
    ): array {
        $datos = $fila->datos;
        $rol = Role::from((string) $datos['rol']);

        [, $estadoUsuario] = $this->upsertUsuario(
            cedula: (string) $datos['cedula'],
            nombre: (string) $datos['nombre'],
            correo: is_string($datos['correo']) ? $datos['correo'] : null,
            telefono: is_string($datos['telefono']) ? $datos['telefono'] : null,
            sexo: is_string($datos['sexo']) ? $datos['sexo'] : null,
            rol: $rol,
            importacion: $importacion,
            actor: $actor,
            actualizarExistentes: $actualizarExistentes,
            enviarActivacion: $enviarActivacion,
            bitacora: $bitacora,
            activaciones: $activaciones,
        );

        return ['usuario' => $estadoUsuario];
    }

    /** @return array{usuario: string, estudiante: string, vinculo: string} */
    private function aplicarRepresentanteEstudiante(
        ImportacionFila $fila,
        Importacion $importacion,
        ?User $actor,
        bool $actualizarExistentes,
        bool $enviarActivacion,
        Bitacora $bitacora,
        ActivacionService $activaciones,
    ): array {
        $datos = $fila->datos;

        [$representante, $estadoUsuario] = $this->upsertUsuario(
            cedula: (string) $datos['representante_cedula'],
            nombre: (string) $datos['representante_nombre'],
            correo: is_string($datos['representante_correo']) ? $datos['representante_correo'] : null,
            telefono: is_string($datos['representante_telefono']) ? $datos['representante_telefono'] : null,
            sexo: is_string($datos['representante_sexo']) ? $datos['representante_sexo'] : null,
            rol: Role::Representante,
            importacion: $importacion,
            actor: $actor,
            actualizarExistentes: $actualizarExistentes,
            enviarActivacion: $enviarActivacion,
            bitacora: $bitacora,
            activaciones: $activaciones,
        );

        [$estudiante, $estadoEstudiante] = $this->upsertEstudiante($datos, $actualizarExistentes);

        $parentesco = Parentesco::from((string) $datos['parentesco']);
        $principal = (bool) ($datos['principal'] ?? false);
        $estadoVinculo = $this->upsertVinculo(
            $estudiante,
            $representante,
            $parentesco,
            $principal,
            $actualizarExistentes,
            $actor,
            $bitacora,
        );

        return [
            'usuario' => $estadoUsuario,
            'estudiante' => $estadoEstudiante,
            'vinculo' => $estadoVinculo,
        ];
    }

    /**
     * Busca o crea el usuario por `username` (cédula), asegura que tenga `$rol`
     * y opcionalmente actualiza sus datos o envía el enlace de activación en la
     * cola `emails`.
     *
     * @return array{0: User, 1: 'creado'|'actualizado'|'existente'}
     */
    private function upsertUsuario(
        string $cedula,
        string $nombre,
        ?string $correo,
        ?string $telefono,
        ?string $sexo,
        Role $rol,
        Importacion $importacion,
        ?User $actor,
        bool $actualizarExistentes,
        bool $enviarActivacion,
        Bitacora $bitacora,
        ActivacionService $activaciones,
    ): array {
        $user = User::withTrashed()->where('username', $cedula)->lockForUpdate()->first();

        if ($user === null) {
            if ($correo === null || $correo === '') {
                throw new RuntimeException(__('usuarios.importacion.sin_correo'));
            }
            if (User::withTrashed()->where('email', $correo)->exists()) {
                throw new RuntimeException(__('usuarios.importacion.correo_otra_persona'));
            }

            $user = new User([
                'name' => $nombre,
                'username' => $cedula,
                'email' => $correo,
                'telefono' => $telefono,
                'sexo' => $sexo,
            ]);
            $user->forceFill(['password' => Str::password(40), 'activated_at' => null])->save();

            PermissionEvents::withoutEvents(fn () => $user->assignRole($rol));

            $bitacora->registrar($user, TipoActividad::Importado, $actor, [
                'importacion_id' => $importacion->id,
            ]);

            if ($enviarActivacion) {
                $activaciones->emitir($user, $actor, masiva: true);
            }

            return [$user, 'creado'];
        }

        if ($user->trashed()) {
            throw new RuntimeException(__('usuarios.importacion.cuenta_de_baja'));
        }

        $actualizado = false;

        if (! $user->hasRole($rol)) {
            PermissionEvents::withoutEvents(fn () => $user->assignRole($rol));
            $bitacora->registrar($user, TipoActividad::RolCambiado, $actor, [
                'rol' => $rol->value,
                'cambio' => 'agregado',
            ]);
            PermissionEvents::notifyUsers([$user->id]);
        }

        if ($actualizarExistentes) {
            if ($correo !== null && $correo !== '' && mb_strtolower($correo) !== mb_strtolower($user->email)) {
                $correoOcupado = User::withTrashed()
                    ->where('email', $correo)
                    ->whereKeyNot($user->id)
                    ->exists();
                if ($correoOcupado) {
                    throw new RuntimeException(__('usuarios.importacion.correo_otra_persona'));
                }
                $user->email = $correo;
            }

            $user->name = $nombre;
            if ($telefono !== null) {
                $user->telefono = $telefono;
            }
            if ($sexo !== null) {
                $user->sexo = $sexo;
            }

            $cambios = array_keys($user->getDirty());
            if ($cambios !== []) {
                $user->save();
                $bitacora->registrar($user, TipoActividad::DatosActualizados, $actor, ['campos' => $cambios]);
                $actualizado = true;
            }
        }

        return [$user, $actualizado ? 'actualizado' : 'existente'];
    }

    /**
     * @param  array<string, mixed>  $datos
     * @return array{0: Estudiante, 1: 'creado'|'actualizado'|'existente'}
     */
    private function upsertEstudiante(array $datos, bool $actualizarExistentes): array
    {
        $cedula = (string) $datos['estudiante_cedula'];
        $estudiante = Estudiante::query()->where('cedula', $cedula)->lockForUpdate()->first();

        $atributos = [
            'nacionalidad' => $datos['estudiante_nacionalidad'],
            'nombres' => $datos['estudiante_nombres'],
            'apellidos' => $datos['estudiante_apellidos'],
            'fecha_nacimiento' => $datos['estudiante_fecha_nacimiento'],
            'sexo' => $datos['estudiante_sexo'],
            'direccion' => $datos['estudiante_direccion'],
        ];

        if ($estudiante === null) {
            $estudiante = Estudiante::create([
                'cedula' => $cedula,
                ...$atributos,
                'estado' => EstadoEstudiante::Activo->value,
            ]);

            return [$estudiante, 'creado'];
        }

        if ($actualizarExistentes) {
            $cambios = $atributos;
            if ($cambios['direccion'] === null) {
                unset($cambios['direccion']);
            }
            $estudiante->fill($cambios);
            if ($estudiante->isDirty()) {
                $estudiante->save();

                return [$estudiante, 'actualizado'];
            }
        }

        return [$estudiante, 'existente'];
    }

    /** @return 'creado'|'actualizado'|'existente' */
    private function upsertVinculo(
        Estudiante $estudiante,
        User $representante,
        Parentesco $parentesco,
        bool $principal,
        bool $actualizarExistentes,
        ?User $actor,
        Bitacora $bitacora,
    ): string {
        $vinculo = Representacion::query()
            ->where('estudiante_id', $estudiante->id)
            ->where('user_id', $representante->id)
            ->lockForUpdate()
            ->first();

        if ($vinculo === null) {
            if ($principal) {
                Representacion::query()
                    ->where('estudiante_id', $estudiante->id)
                    ->where('principal', true)
                    ->update(['principal' => false]);
            }

            $estudiante->representantes()->attach($representante->id, [
                'parentesco' => $parentesco->value,
                'principal' => $principal,
            ]);

            $bitacora->registrar($representante, TipoActividad::EstudianteVinculado, $actor, [
                'estudiante_id' => $estudiante->id,
                'nombre' => $estudiante->nombreCompleto(),
                'parentesco' => $parentesco->value,
            ]);

            return 'creado';
        }

        if ($actualizarExistentes) {
            if ($principal && ! $vinculo->principal) {
                Representacion::query()
                    ->where('estudiante_id', $estudiante->id)
                    ->where('principal', true)
                    ->where('user_id', '!=', $representante->id)
                    ->update(['principal' => false]);
            }

            $vinculo->fill([
                'parentesco' => $parentesco->value,
                'principal' => $principal,
            ]);

            if ($vinculo->isDirty()) {
                $vinculo->save();

                return 'actualizado';
            }
        }

        return 'existente';
    }
}
