<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\OrigenTasaCambio;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Support\Dinero;
use Carbon\CarbonImmutable;
use DOMDocument;
use DOMXPath;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

/**
 * Gestión y sincronización de la tasa oficial del BCV
 * (docs/fases/fase-5-finanzas.md §3.2 y §4.1).
 */
class TasaBcvService
{
    public const MONEDA_ORIGEN = 'USD';

    public function vigente(): ?TasaCambio
    {
        return TasaCambio::vigente(self::MONEDA_ORIGEN);
    }

    /** @return LengthAwarePaginator<int, TasaCambio> */
    public function listar(int $perPage = 15): LengthAwarePaginator
    {
        return TasaCambio::query()
            ->where('moneda_origen', self::MONEDA_ORIGEN)
            ->with('registradaPor:id,name,username')
            ->orderByDesc('fecha_valor')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function registrarManual(
        string $tasaDecimal,
        string $fechaValor,
        User $actor,
        ?string $observacion = null,
    ): TasaCambio {
        $tasaX10000 = Dinero::tasaDesdeDecimal($tasaDecimal);

        $tasa = $this->guardarTasa(
            fechaValor: $fechaValor,
            tasaX10000: $tasaX10000,
            origen: OrigenTasaCambio::Manual,
            actorId: $actor->id,
            observacion: $observacion !== null && trim($observacion) !== '' ? trim($observacion) : null,
        );

        return $tasa->fresh(['registradaPor:id,name,username']);
    }

    /**
     * Consulta la tasa oficial del BCV (HTML oficial y luego fallback JSON HTTPS)
     * sin desactivar nunca la verificación TLS.
     *
     * Si la sincronización es automática (`$actor === null`) y ya existe una tasa
     * `manual` para esa `fecha_valor`, la respeta sin sobrescribirla.
     *
     * @throws RuntimeException si ambos proveedores fallan o devuelven datos inválidos.
     */
    public function sincronizar(?User $actor = null): TasaCambio
    {
        $obtenida = $this->consultarBcvOficial() ?? $this->consultarFallbackJson();

        if ($obtenida === null) {
            throw new RuntimeException(__('finanzas.tasa_sincronizacion_error'));
        }

        $existente = TasaCambio::query()
            ->where('moneda_origen', self::MONEDA_ORIGEN)
            ->whereDate('fecha_valor', $obtenida['fecha_valor'])
            ->first();

        if ($actor === null && $existente !== null && $existente->origen === OrigenTasaCambio::Manual) {
            return $existente->load('registradaPor:id,name,username');
        }

        $tasa = $this->guardarTasa(
            fechaValor: $obtenida['fecha_valor'],
            tasaX10000: $obtenida['tasa_x10000'],
            origen: OrigenTasaCambio::BcvAuto,
            actorId: $actor?->id,
            observacion: $obtenida['observacion'],
            existente: $existente,
        );

        return $tasa->fresh(['registradaPor:id,name,username']);
    }

    private function guardarTasa(
        string $fechaValor,
        int $tasaX10000,
        OrigenTasaCambio $origen,
        ?int $actorId,
        ?string $observacion,
        ?TasaCambio $existente = null,
    ): TasaCambio {
        $registro = $existente ?? TasaCambio::query()
            ->where('moneda_origen', self::MONEDA_ORIGEN)
            ->whereDate('fecha_valor', $fechaValor)
            ->first();

        if ($registro !== null) {
            $registro->fill([
                'tasa_x10000' => $tasaX10000,
                'origen' => $origen,
                'registrada_por' => $actorId,
                'observacion' => $observacion,
            ]);
            $registro->save();

            return $registro;
        }

        return TasaCambio::query()->create([
            'moneda_origen' => self::MONEDA_ORIGEN,
            'fecha_valor' => $fechaValor,
            'tasa_x10000' => $tasaX10000,
            'origen' => $origen,
            'registrada_por' => $actorId,
            'observacion' => $observacion,
        ]);
    }

    /** @return array{tasa_x10000: int, fecha_valor: string, observacion: string}|null */
    private function consultarBcvOficial(): ?array
    {
        $url = (string) config('finanzas.bcv.url_oficial', 'https://www.bcv.org.ve/');
        $timeout = max(3, (int) config('finanzas.bcv.timeout_segundos', 12));

        try {
            $respuesta = Http::timeout($timeout)
                ->withHeaders(['User-Agent' => 'Gedure/1.0'])
                ->get($url);

            if (! $respuesta->successful()) {
                return null;
            }

            $html = $respuesta->body();
            if (trim($html) === '') {
                return null;
            }

            $prevErrors = libxml_use_internal_errors(true);
            $doc = new DOMDocument;
            $cargado = @$doc->loadHTML($html);
            libxml_clear_errors();
            libxml_use_internal_errors($prevErrors);

            if (! $cargado) {
                return null;
            }

            $xpath = new DOMXPath($doc);
            $nodoValor = $xpath->query('//*[@id="dolar"]//strong')?->item(0);
            if ($nodoValor === null) {
                return null;
            }

            $tasaX10000 = $this->normalizarTasaX10000($nodoValor->textContent);
            if ($tasaX10000 === null) {
                return null;
            }

            $tz = (string) config('app.school_timezone', 'America/Caracas');
            $fechaValor = CarbonImmutable::now($tz)->toDateString();

            $nodoFecha = $xpath->query('//span[@property="dc:date"]/@content')?->item(0)
                ?? $xpath->query('//*[contains(@class, "dinpro")]//span[@content]/@content')?->item(0);

            if ($nodoFecha !== null && preg_match('/^\d{4}-\d{2}-\d{2}/', trim($nodoFecha->nodeValue ?? ''), $m) === 1) {
                $fechaValor = $m[0];
            }

            return [
                'tasa_x10000' => $tasaX10000,
                'fecha_valor' => $fechaValor,
                'observacion' => 'Sincronizada desde BCV oficial.',
            ];
        } catch (Throwable) {
            return null;
        }
    }

    /** @return array{tasa_x10000: int, fecha_valor: string, observacion: string}|null */
    private function consultarFallbackJson(): ?array
    {
        $url = (string) config('finanzas.bcv.url_fallback', 'https://rates.dolarvzla.com/bcv/current.json');
        $timeout = max(3, (int) config('finanzas.bcv.timeout_segundos', 12));

        try {
            $respuesta = Http::timeout($timeout)->acceptJson()->get($url);
            if (! $respuesta->successful()) {
                return null;
            }

            $body = $respuesta->body();
            $data = json_decode($body, true);
            if (! is_array($data)) {
                return null;
            }

            $esDolarVzla = isset($data['current']) && is_array($data['current']) && array_key_exists('usd', $data['current']);
            $valorTexto = null;

            if ($esDolarVzla) {
                if (preg_match('/"current"\s*:\s*\{[^{}]*"usd"\s*:\s*"?(\d+(?:[.,]\d+)?)"?/', $body, $m) === 1) {
                    $valorTexto = $m[1];
                } elseif (is_scalar($data['current']['usd'])) {
                    $valorTexto = (string) $data['current']['usd'];
                }
            } elseif (preg_match('/"(?:promedio|valor)"\s*:\s*"?(\d+(?:[.,]\d+)?)"?/', $body, $m) === 1) {
                $valorTexto = $m[1];
            } elseif (isset($data['promedio']) && is_scalar($data['promedio'])) {
                $valorTexto = (string) $data['promedio'];
            } elseif (isset($data['valor']) && is_scalar($data['valor'])) {
                $valorTexto = (string) $data['valor'];
            }

            if ($valorTexto === null) {
                return null;
            }

            $tasaX10000 = $this->normalizarTasaX10000($valorTexto);
            if ($tasaX10000 === null) {
                return null;
            }

            $tz = (string) config('app.school_timezone', 'America/Caracas');
            $fechaValor = CarbonImmutable::now($tz)->toDateString();
            $rawFecha = $esDolarVzla
                ? ($data['current']['date'] ?? null)
                : ($data['fechaActualizacion'] ?? $data['fecha_actualizacion'] ?? $data['fecha'] ?? null);

            if (is_string($rawFecha) && trim($rawFecha) !== '') {
                try {
                    $fechaValor = preg_match('/^\d{4}-\d{2}-\d{2}$/', trim($rawFecha)) === 1
                        ? trim($rawFecha)
                        : CarbonImmutable::parse($rawFecha)->setTimezone($tz)->toDateString();
                } catch (Throwable) {
                    // Mantiene la fecha actual en `SCHOOL_TIMEZONE` si la fecha externa no es parseable.
                }
            }

            return [
                'tasa_x10000' => $tasaX10000,
                'fecha_valor' => $fechaValor,
                'observacion' => $esDolarVzla
                    ? 'Sincronizada desde DolarVZLA (BCV).'
                    : 'Sincronizada desde proveedor de respaldo.',
            ];
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Convierte una cadena numérica con coma o punto decimal a `tasa_x10000`
     * redondeando exactamente a 4 decimales (mitad hacia arriba, sin `float`).
     */
    private function normalizarTasaX10000(string $texto): ?int
    {
        $limpio = preg_replace('/[^\d.,]/', '', trim($texto)) ?? '';
        if ($limpio === '') {
            return null;
        }

        if (str_contains($limpio, '.') && str_contains($limpio, ',')) {
            $limpio = str_replace('.', '', $limpio);
            $limpio = str_replace(',', '.', $limpio);
        } elseif (str_contains($limpio, ',')) {
            $limpio = str_replace(',', '.', $limpio);
        }

        if (preg_match('/^(\d+)(?:\.(\d+))?$/', $limpio, $m) !== 1) {
            return null;
        }

        $entero = (int) $m[1];
        $fraccion = $m[2] ?? '';
        $cuatroDecimales = (int) str_pad(substr($fraccion, 0, 4), 4, '0');
        $quintoDigito = isset($fraccion[4]) ? (int) $fraccion[4] : 0;

        $tasaX10000 = $entero * Dinero::ESCALA_TASA + $cuatroDecimales + ($quintoDigito >= 5 ? 1 : 0);

        return $tasaX10000 > 0 ? $tasaX10000 : null;
    }
}
