<?php

namespace App\Services\Usuarios\Importacion;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Role;
use App\Enums\Usuarios\EstadoEstudiante;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\TipoActividad;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\Academico\Inscripcion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Models\Usuarios\Importacion;
use App\Models\Usuarios\ImportacionFila;
use App\Models\Usuarios\Representacion;
use App\Services\Academico\ResolutorSeccionImportacion;
use App\Services\Usuarios\ActivacionService;
use App\Services\Usuarios\Bitacora;
use App\Support\PermissionEvents;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Aplicación transaccional e idempotente de una fila validada de importación
 * (upsert de usuario por cédula, estudiante por cédula y vínculo N:M, con
 * bitácora y envío opcional de activación en cola `emails`).
 */
class AplicadorFilaImportacion
{
    public function __construct(
        private readonly Bitacora $bitacora,
        private readonly ActivacionService $activaciones,
    ) {}

    /** @return array<string, string> */
    public function aplicar(
        ImportacionFila $fila,
        Importacion $importacion,
        ?User $actor,
        bool $actualizarExistentes,
        bool $enviarActivacion,
    ): array {
        return $importacion->tipo === TipoImportacion::Personal
            ? $this->aplicarPersonal($fila, $importacion, $actor, $actualizarExistentes, $enviarActivacion)
            : $this->aplicarRepresentanteEstudiante($fila, $importacion, $actor, $actualizarExistentes, $enviarActivacion);
    }

    /** @return array{usuario: string} */
    private function aplicarPersonal(
        ImportacionFila $fila,
        Importacion $importacion,
        ?User $actor,
        bool $actualizarExistentes,
        bool $enviarActivacion,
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
        );

        return ['usuario' => $estadoUsuario];
    }

    /** @return array{usuario: string, estudiante: string, vinculo: string, inscripcion?: string} */
    private function aplicarRepresentanteEstudiante(
        ImportacionFila $fila,
        Importacion $importacion,
        ?User $actor,
        bool $actualizarExistentes,
        bool $enviarActivacion,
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
        );

        $resultado = [
            'usuario' => $estadoUsuario,
            'estudiante' => $estadoEstudiante,
            'vinculo' => $estadoVinculo,
        ];

        $seccionTexto = is_string($datos['seccion'] ?? null) ? $datos['seccion'] : null;
        if ($seccionTexto !== null && $seccionTexto !== '') {
            $resultado['inscripcion'] = $this->upsertInscripcion(
                $estudiante,
                $seccionTexto,
                $actualizarExistentes,
                $actor,
            );
        }

        return $resultado;
    }

    /** @return array{0: User, 1: 'creado'|'actualizado'|'existente'} */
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

            $this->bitacora->registrar($user, TipoActividad::Importado, $actor, [
                'importacion_id' => $importacion->id,
            ]);

            if ($enviarActivacion) {
                $this->activaciones->emitir($user, $actor, masiva: true);
            }

            return [$user, 'creado'];
        }

        if ($user->trashed()) {
            throw new RuntimeException(__('usuarios.importacion.cuenta_de_baja'));
        }

        $actualizado = false;

        if (! $user->hasRole($rol)) {
            PermissionEvents::withoutEvents(fn () => $user->assignRole($rol));
            $this->bitacora->registrar($user, TipoActividad::RolCambiado, $actor, [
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
                $this->bitacora->registrar($user, TipoActividad::DatosActualizados, $actor, ['campos' => $cambios]);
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

            $this->bitacora->registrar($representante, TipoActividad::EstudianteVinculado, $actor, [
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

    /**
     * Inscribe idempotentemente al estudiante en la sección del periodo activo
     * (docs/fases/fase-2-academico.md §4.4).
     *
     * @return 'creada'|'actualizada'|'existente'
     */
    private function upsertInscripcion(
        Estudiante $estudiante,
        string $seccionTexto,
        bool $actualizarExistentes,
        ?User $actor,
    ): string {
        $res = (new ResolutorSeccionImportacion)->resolver($seccionTexto);
        if ($res['error'] !== null || $res['seccion'] === null) {
            throw new RuntimeException($res['error'] ?? __('academico.seccion_no_encontrada'));
        }

        $seccion = $res['seccion'];

        $inscripcion = Inscripcion::query()
            ->where('estudiante_id', $estudiante->id)
            ->where('periodo_escolar_id', $seccion->periodo_escolar_id)
            ->lockForUpdate()
            ->first();

        if ($inscripcion === null) {
            if ($estudiante->estado !== EstadoEstudiante::Activo) {
                throw new RuntimeException(__('academico.inscripcion_estudiante_no_activo'));
            }

            $siguiente = ((int) Inscripcion::query()
                ->where('seccion_id', $seccion->id)
                ->where('estado', EstadoInscripcion::Activa)
                ->max('numero_lista')) + 1;

            Inscripcion::create([
                'periodo_escolar_id' => $seccion->periodo_escolar_id,
                'seccion_id' => $seccion->id,
                'estudiante_id' => $estudiante->id,
                'numero_lista' => $siguiente,
                'estado' => EstadoInscripcion::Activa,
                'fecha_inscripcion' => now(config('app.school_timezone'))->toDateString(),
                'inscrito_por' => $actor?->id,
            ]);

            return 'creada';
        }

        if ($actualizarExistentes && $inscripcion->seccion_id !== $seccion->id) {
            $inscripcion->forceFill(['seccion_id' => $seccion->id])->save();

            return 'actualizada';
        }

        return 'existente';
    }
}
