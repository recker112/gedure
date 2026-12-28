<?php

namespace App\Providers;

use GuzzleHttp\Client;
use NotificationChannels\WebPush\WebPushServiceProvider as BaseWebPushServiceProvider;
use Psr\Http\Client\ClientInterface;

/**
 * Aplica `webpush.client_options` al cliente HTTP de `WebPushChannel`.
 *
 * En Laravel >= 13.13, `Http::timeout(30)->withOptions($options)->buildClient()`
 * en el provider base descarta las opciones (timeouts y `allow_redirects`).
 * Se registra en `bootstrap/providers.php` después del provider del paquete
 * para heredar solo `boot()` y sobrescribir el binding contextual con un
 * `GuzzleHttp\Client` configurado correctamente.
 */
class WebPushServiceProvider extends BaseWebPushServiceProvider
{
    public function register(): void
    {
        // El provider del paquete ya registra la configuración y el comando.
    }

    /**
     * @param  array<mixed>  $options
     */
    protected function webPushClient(array $options): ClientInterface
    {
        return new Client($options);
    }
}
