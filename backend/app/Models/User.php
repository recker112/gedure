<?php

namespace App\Models;

use App\Enums\Usuarios\EstadoCuenta;
use App\Enums\Usuarios\Sexo;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Seccion;
use App\Models\Auth\PushSubscription;
use App\Models\Auth\SecurityCode;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\PagoReportado;
use App\Models\Usuarios\Activacion;
use App\Models\Usuarios\Actividad;
use App\Models\Usuarios\Estudiante;
use App\Models\Usuarios\Representacion;
use App\Policies\Usuarios\UserPolicy;
use App\Rules\PushEndpoint;
use App\Support\NotificationPreferences;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use NotificationChannels\WebPush\HasPushSubscriptions;
use Spatie\Permission\Traits\HasRoles;

/**
 * Persona con acceso a Gedure. Inicia sesión con `username` (cédula o usuario)
 * o con `email`, en el mismo campo `login` (ver AuthService::findByLogin).
 *
 * `username` nunca debe contener `@`: así el login distingue sin ambigüedad un
 * correo de un usuario.
 *
 * Roles y permisos con spatie/laravel-permission (guard `web`): en código se
 * pregunta con `can()`, nunca con `hasPermissionTo()`, para que el owner pase
 * por `Gate::before`. Ver docs/backend/permisos.md.
 *
 * Autorización sobre una cuenta concreta (a un owner solo lo gestiona otro
 * owner): `App\Policies\Usuarios\UserPolicy`.
 *
 * Estado de la cuenta (docs/fases/fase-1-usuarios.md §2.1), derivado de las
 * fechas en `estado()`: la baja (`SoftDeletes`) manda, luego la suspensión
 * (`suspended_*`) y luego la activación pendiente (`activated_at` null). Las
 * columnas de estado no son asignables en masa: las escriben los Services con
 * `forceFill`. El global scope de SoftDeletes deja a las bajas fuera del login y
 * de Sanctum (401); `withTrashed()` donde deban verse (gestión, bitácora).
 */
#[Fillable(['name', 'username', 'email', 'password', 'telefono', 'direccion', 'sexo'])]
#[Hidden(['password', 'remember_token'])]
#[UsePolicy(UserPolicy::class)]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasPushSubscriptions, HasRoles, Notifiable, SoftDeletes;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password_changed_at' => 'datetime',
            'password' => 'hashed',
            'sexo' => Sexo::class,
            'activated_at' => 'datetime',
            'last_login_at' => 'datetime',
            'suspended_at' => 'datetime',
            'notification_preferences' => 'array',
        ];
    }

    /** Estado derivado: baja → suspendido → pendiente → activo. */
    public function estado(): EstadoCuenta
    {
        return match (true) {
            $this->trashed() => EstadoCuenta::Baja,
            $this->isSuspended() => EstadoCuenta::Suspendido,
            ! $this->isActivated() => EstadoCuenta::Pendiente,
            default => EstadoCuenta::Activo,
        };
    }

    public function isSuspended(): bool
    {
        return $this->suspended_at !== null;
    }

    /** Si ya eligió su contraseña (las cuentas creadas por administración nacen pendientes). */
    public function isActivated(): bool
    {
        return $this->activated_at !== null;
    }

    /** Valores del filtro `estado` del listado (`GET /usuarios`), para `conEstado()`. */
    public const FILTROS_ESTADO = ['actuales', 'activos', 'pendientes', 'suspendidos', 'bajas', 'todos'];

    /**
     * Filtro por estado de la cuenta, con la misma prioridad que `estado()`: una
     * baja solo sale en `bajas` y `todos`, y una suspendida pendiente cuenta como
     * suspendida. `actuales` = todas menos las bajas (lo que hace el global scope
     * de SoftDeletes).
     *
     * @param  Builder<User>  $query
     */
    #[Scope]
    protected function conEstado(Builder $query, string $estado): void
    {
        match ($estado) {
            'actuales' => null,
            'activos' => $query->whereNull('suspended_at')->whereNotNull('activated_at'),
            'pendientes' => $query->whereNull('suspended_at')->whereNull('activated_at'),
            'suspendidos' => $query->whereNotNull('suspended_at'),
            'bajas' => $query->onlyTrashed(),
            'todos' => $query->withTrashed(),
        };
    }

    /**
     * Quien la suspendió (`null` si no está suspendida o esa cuenta ya no existe),
     * también dado de baja.
     *
     * @return BelongsTo<User, $this>
     */
    public function suspendedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'suspended_by')->withTrashed();
    }

    /**
     * Quien la dio de baja, también dado de baja.
     *
     * @return BelongsTo<User, $this>
     */
    public function deletedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'deleted_by')->withTrashed();
    }

    /**
     * Estudiantes vinculados a este representante (`estudiante_representante`).
     *
     * @return BelongsToMany<Estudiante, $this, Representacion>
     */
    public function estudiantes(): BelongsToMany
    {
        return $this->belongsToMany(Estudiante::class, 'estudiante_representante', 'user_id', 'estudiante_id')
            ->using(Representacion::class)
            ->withPivot('id', 'parentesco', 'principal')
            ->withTimestamps()
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres');
    }

    /**
     * Bitácora de la persona (`App\Services\Usuarios\Bitacora`).
     *
     * @return HasMany<Actividad, $this>
     */
    public function actividades(): HasMany
    {
        return $this->hasMany(Actividad::class);
    }

    /**
     * Enlace de activación (uno por persona; reenviar rota su token). Ver
     * `App\Services\Usuarios\ActivacionService`.
     *
     * @return HasOne<Activacion, $this>
     */
    public function activacion(): HasOne
    {
        return $this->hasOne(Activacion::class);
    }

    /**
     * Códigos de seguridad (2FA y restablecimiento de contraseña).
     *
     * @return HasMany<SecurityCode, $this>
     */
    public function securityCodes(): HasMany
    {
        return $this->hasMany(SecurityCode::class);
    }

    /**
     * Asignaciones profesor–materia–sección (docs/fases/fase-2-academico.md §2.8).
     *
     * @return HasMany<Asignacion, $this>
     */
    public function asignaciones(): HasMany
    {
        return $this->hasMany(Asignacion::class, 'profesor_id');
    }

    /**
     * Secciones donde esta persona figura como docente guía.
     *
     * @return HasMany<Seccion, $this>
     */
    public function seccionesGuiadas(): HasMany
    {
        return $this->hasMany(Seccion::class, 'docente_guia_id');
    }

    /**
     * Monedero de crédito escolar en USD referencial (docs/fases/fase-5-finanzas.md §3.7).
     *
     * @return HasOne<Monedero, $this>
     */
    public function monedero(): HasOne
    {
        return $this->hasOne(Monedero::class, 'user_id');
    }

    /**
     * Deudas asignadas a este representante como responsable de pago.
     *
     * @return HasMany<Deuda, $this>
     */
    public function deudas(): HasMany
    {
        return $this->hasMany(Deuda::class, 'representante_id');
    }

    /**
     * Pagos bancarios reportados por este representante.
     *
     * @return HasMany<PagoReportado, $this>
     */
    public function pagosReportados(): HasMany
    {
        return $this->hasMany(PagoReportado::class, 'representante_id');
    }

    /**
     * Guías (tours) vistas por la persona.
     *
     * @return HasMany<UserTour, $this>
     */
    public function tours(): HasMany
    {
        return $this->hasMany(UserTour::class);
    }

    public function aceptaNotificacion(string $type): bool
    {
        return NotificationPreferences::estaHabilitada($this, $type);
    }

    /**
     * Suscripciones Web Push elegibles: cuenta activa, token Sanctum vigente
     * (`isActiveSession()`) y endpoint permitido por `PushEndpoint`.
     *
     * @return EloquentCollection<int, PushSubscription>
     */
    public function routeNotificationForWebPush(): EloquentCollection
    {
        if ($this->trashed() || $this->isSuspended()) {
            return new EloquentCollection;
        }

        return $this->pushSubscriptions()
            ->whereHas('token', fn (Builder $query) => $query->maybeActive())
            ->with('token')
            ->get()
            ->filter(fn (PushSubscription $subscription) => $subscription->token !== null
                && $subscription->token->isActiveSession()
                && PushEndpoint::allows($subscription->endpoint))
            ->values();
    }

    /**
     * Mapa `{ [tour_key]: { version, status } }` para la respuesta de sesión.
     * Siempre devuelve un objeto JSON (`{}` si está vacío).
     */
    public function toursPayload(): \stdClass
    {
        return (object) $this->tours()
            ->get(['tour_key', 'version', 'status'])
            ->mapWithKeys(fn (UserTour $tour) => [
                $tour->tour_key => [
                    'version' => $tour->version,
                    'status' => $tour->status->value,
                ],
            ])
            ->all();
    }
}
