<?php

namespace App\Providers;

use App\Enums\Role;
use App\Models\Auth\PersonalAccessToken;
use App\Models\Documentos\Boleta;
use App\Models\Notas\NotaLapso;
use App\Policies\Documentos\BoletaPolicy;
use App\Policies\Notas\NotaPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Model::preventLazyLoading(! $this->app->environment('production'));
        $this->configureRateLimiting();
        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);
        $this->configureTokenExpiration();
        $this->configureOwner();
        Gate::policy(NotaLapso::class, NotaPolicy::class);
        Gate::policy(Boleta::class, BoletaPolicy::class);
        Password::defaults(fn () => Password::min(8)->letters()->numbers());
    }

    /**
     * El owner pasa cualquier comprobación de autorización (`can()`, políticas,
     * middleware `permission:` de spatie, que usa `canAny()`) sin tener permisos
     * asignados. Devolver null deja decidir al resto (permisos, políticas).
     * Ojo: `hasPermissionTo()` / `hasRole()` no pasan por la Gate.
     */
    protected function configureOwner(): void
    {
        Gate::before(fn ($user) => method_exists($user, 'hasRole') && $user->hasRole(Role::Owner) ? true : null);
    }

    /**
     * Caducidad por inactividad de los tokens de Sanctum (config/sanctum.php,
     * `idle_remember` / `idle_session`).
     *
     * Sanctum ya ha comprobado el tope absoluto (`expiration`) y el `expires_at`
     * del token al llamar al callback (`$isValid`), y actualiza `last_used_at`
     * DESPUÉS de él (Laravel\Sanctum\Guard), así que aquí se ve el último uso
     * anterior a esta petición.
     */
    protected function configureTokenExpiration(): void
    {
        Sanctum::authenticateAccessTokensUsing(function (PersonalAccessToken $token, bool $isValid): bool {
            if (! $isValid) {
                return false;
            }

            return ! $token->isIdle();
        });
    }

    /**
     * Limitadores de las rutas de autenticación (`throttle:<nombre>`).
     *
     * La clave es SOLO la IP del cliente, nunca el usuario, la cédula ni el
     * correo: con una clave por cuenta, un atacante podría agotar a propósito el
     * cupo de una víctima y bloquearle el login o el restablecimiento de
     * contraseña. Laravel antepone el nombre del limitador a la clave, así que no
     * chocan entre sí; dentro de un mismo limitador, en cambio, dos límites con la
     * misma clave comparten contador, por eso los límites por hora llevan el
     * prefijo `hora|`.
     *
     * Depende de que `$request->ip()` sea la IP real detrás de Nginx Proxy Manager
     * y Caddy: ver `trustProxies` en bootstrap/app.php.
     */
    protected function configureRateLimiting(): void
    {
        // Credenciales: tras la contraseña aún hace falta el 2FA, así que 10/min
        // basta para frenar la fuerza bruta sin molestar a un aula tras NAT
        RateLimiter::for('auth.login', fn (Request $request) => [
            $this->limit(Limit::perMinute(10)->by($request->ip())),
        ]);

        // Código del 2FA: 6 caracteres de 31 símbolos (~887 M combinaciones) que
        // caducan a los 15 min y admiten 5 fallos; 10/min por IP lo hace inalcanzable
        RateLimiter::for('auth.2fa', fn (Request $request) => [
            $this->limit(Limit::perMinute(10)->by($request->ip())),
        ]);

        // Reenvío del código del 2FA: manda correos, así que se limita también por hora
        RateLimiter::for('auth.2fa.resend', fn (Request $request) => [
            $this->limit(Limit::perMinute(3)->by($request->ip())),
            $this->limit(Limit::perHour(20)->by('hora|'.$request->ip())),
        ]);

        // Envío del código para restablecer la contraseña (pública): manda correos
        RateLimiter::for('auth.security.email', fn (Request $request) => [
            $this->limit(Limit::perMinute(3)->by($request->ip())),
            $this->limit(Limit::perHour(20)->by('hora|'.$request->ip())),
        ]);

        // Cambio de contraseña con el código (pública): el tope por hora frena la
        // fuerza bruta sostenida desde una IP; un usuario legítimo no pasa de unos pocos
        RateLimiter::for('auth.security.password', fn (Request $request) => [
            $this->limit(Limit::perMinute(10)->by($request->ip())),
            $this->limit(Limit::perHour(40)->by('hora|'.$request->ip())),
        ]);

        // Activación de cuentas (pública): ver el enlace y elegir la contraseña.
        // El token tiene 64 caracteres aleatorios, así que el límite solo frena
        // el abuso; una persona usa unas pocas peticiones
        RateLimiter::for('auth.activacion', fn (Request $request) => [
            $this->limit(Limit::perMinute(10)->by($request->ip())),
            $this->limit(Limit::perHour(60)->by('hora|'.$request->ip())),
        ]);

        // Cambio de correo propio (autenticado): envío y confirmación del código
        RateLimiter::for('cuenta.email.solicitar', fn (Request $request) => [
            $this->limit(Limit::perMinute(3)->by($request->user()?->id ?? $request->ip())),
            $this->limit(Limit::perHour(10)->by('hora|'.($request->user()?->id ?? $request->ip()))),
        ]);

        RateLimiter::for('cuenta.email.confirmar', fn (Request $request) => [
            $this->limit(Limit::perMinute(10)->by($request->user()?->id ?? $request->ip())),
            $this->limit(Limit::perHour(30)->by('hora|'.($request->user()?->id ?? $request->ip()))),
        ]);

        // Formulario público de contacto (/contactanos): anti-spam sin CAPTCHA
        RateLimiter::for('contacto', fn (Request $request) => [
            $this->limit(Limit::perMinute(5)->by($request->ip())),
        ]);

        // Formulario público de preselección (/preseleccion): anti-spam sin CAPTCHA
        RateLimiter::for('preseleccion', fn (Request $request) => [
            $this->limit(Limit::perMinute(5)->by($request->ip())),
            $this->limit(Limit::perHour(20)->by('hora|'.$request->ip())),
        ]);

        // Consulta pública de estado de preselección (/preseleccion/consultar)
        RateLimiter::for('preseleccion.consulta', fn (Request $request) => [
            $this->limit(Limit::perMinute(15)->by($request->ip())),
        ]);

        // Suscripciones Web Push por usuario autenticado
        RateLimiter::for('webpush', fn (Request $request) => [
            $this->limit(Limit::perMinute(20)->by($request->user()?->getKey() ?? $request->ip())),
        ]);
    }

    /**
     * Respuesta 429 en el mismo formato que el resto de la API.
     */
    protected function limit(Limit $limit): Limit
    {
        return $limit->response(fn (Request $request, array $headers) => response()->json([
            'status' => 429,
            'msg' => 'Demasiados intentos. Espera un momento e inténtalo de nuevo',
        ], 429, $headers));
    }
}
