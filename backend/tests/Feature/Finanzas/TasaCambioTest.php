<?php

use App\Enums\Finanzas\OrigenTasaCambio;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Finanzas\TasaCambio;
use Illuminate\Support\Facades\Http;

describe('permisos', function () {
    test('sin permisos de lectura o gestión de tasa responden 403', function () {
        $rep = usuarioCon(Role::Representante);

        comoUsuario($rep)->getJson(route('finanzas.tasas.index'))->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.tasas.store'), [])->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.tasas.sincronizar'))->assertForbidden();

        $lector = usuarioCon(Permission::FinanzasDeudaShow);
        comoUsuario($lector)->getJson(route('finanzas.tasas.index'))->assertOk();
        comoUsuario($lector)->postJson(route('finanzas.tasas.store'), [])->assertForbidden();
        comoUsuario($lector)->postJson(route('finanzas.tasas.sincronizar'))->assertForbidden();
    });
});

describe('POST y GET /api/v1/finanzas/tasas', function () {
    test('registra tasa manual, actualiza la misma fecha y expone la vigente más reciente', function () {
        $admin = usuarioCon(Permission::FinanzasTasaUpdate);

        comoUsuario($admin)
            ->postJson(route('finanzas.tasas.store'), [
                'tasa' => '54.1000',
                'fecha_valor' => '2026-12-17',
                'observacion' => 'Carga inicial',
            ])
            ->assertCreated()
            ->assertJsonPath('data.tasa_x10000', 541000)
            ->assertJsonPath('data.tasa', '54.1000')
            ->assertJsonPath('data.origen', 'manual');

        comoUsuario($admin)
            ->postJson(route('finanzas.tasas.store'), [
                'tasa' => '54,3215',
                'fecha_valor' => '2026-12-18',
            ])
            ->assertCreated()
            ->assertJsonPath('data.tasa_x10000', 543215)
            ->assertJsonPath('data.tasa', '54.3215');

        // Actualización sobre la misma fecha_valor
        comoUsuario($admin)
            ->postJson(route('finanzas.tasas.store'), [
                'tasa' => '54.50',
                'fecha_valor' => '2026-12-18',
                'observacion' => 'Corrección',
            ])
            ->assertCreated()
            ->assertJsonPath('data.tasa', '54.5000');

        expect(TasaCambio::count())->toBe(2);

        comoUsuario($admin)
            ->getJson(route('finanzas.tasas.index'))
            ->assertOk()
            ->assertJsonPath('vigente.fecha_valor', '2026-12-18')
            ->assertJsonPath('vigente.tasa', '54.5000')
            ->assertJsonCount(2, 'data');
    });

    test('rechaza tasas inválidas o fecha mal formada', function () {
        comoUsuario(usuarioCon(Permission::FinanzasTasaUpdate))
            ->postJson(route('finanzas.tasas.store'), [
                'tasa' => '0',
                'fecha_valor' => '18/12/2026',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['tasa', 'fecha_valor']);
    });
});

describe('sincronización BCV', function () {
    test('parsea HTML oficial del BCV redondeando exactamente a 4 decimales', function () {
        $html = <<<'HTML'
        <html><body>
            <div id="dolar"><strong> 54,32158912 </strong></div>
            <div class="pull-right dinpro center">
                <span property="dc:date" content="2026-12-18T00:00:00-04:00">Viernes, 18 Diciembre 2026</span>
            </div>
        </body></html>
        HTML;

        Http::fake([
            'https://www.bcv.org.ve/*' => Http::response($html, 200),
        ]);

        $admin = usuarioCon(Permission::FinanzasTasaUpdate);

        comoUsuario($admin)
            ->postJson(route('finanzas.tasas.sincronizar'))
            ->assertOk()
            ->assertJsonPath('data.tasa_x10000', 543216)
            ->assertJsonPath('data.tasa', '54.3216')
            ->assertJsonPath('data.fecha_valor', '2026-12-18')
            ->assertJsonPath('data.origen', OrigenTasaCambio::BcvAuto->value);
    });

    test('usa el fallback JSON (DolarVZLA) cuando el BCV oficial no responde', function () {
        Http::fake([
            'https://www.bcv.org.ve/*' => Http::response('Error', 503),
            'https://rates.dolarvzla.com/*' => Http::response(
                '{"current":{"date":"2026-12-21","usd":947.40286,"eur":1011.4472},"previous":{"date":"2026-12-18","usd":940.7704}}',
                200,
                ['Content-Type' => 'application/json'],
            ),
        ]);

        $this->artisan('finanzas:sincronizar-bcv')->assertSuccessful();

        $tasa = TasaCambio::vigente();
        expect($tasa)->not->toBeNull()
            ->and($tasa->tasa_x10000)->toBe(9474029)
            ->and($tasa->tasaDecimal())->toBe('947.4029')
            ->and($tasa->fecha_valor->toDateString())->toBe('2026-12-21')
            ->and($tasa->origen)->toBe(OrigenTasaCambio::BcvAuto)
            ->and($tasa->observacion)->toBe('Sincronizada desde DolarVZLA (BCV).');
    });

    test('sincronización automática respeta tasa manual existente para la misma fecha', function () {
        TasaCambio::create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 530000,
            'fecha_valor' => '2026-12-18',
            'origen' => OrigenTasaCambio::Manual,
            'observacion' => 'Fijada manualmente',
        ]);

        Http::fake([
            'https://www.bcv.org.ve/*' => Http::response('Error', 500),
            'https://rates.dolarvzla.com/*' => Http::response([
                'current' => [
                    'date' => '2026-12-18',
                    'usd' => 940.7704,
                ],
            ], 200),
        ]);

        $this->artisan('finanzas:sincronizar-bcv')->assertSuccessful();

        $tasa = TasaCambio::vigente();
        expect($tasa->tasa_x10000)->toBe(530000)
            ->and($tasa->origen)->toBe(OrigenTasaCambio::Manual);
    });

    test('si ambos proveedores fallan responde 502 y comando devuelve failure', function () {
        Http::fake([
            'https://www.bcv.org.ve/*' => Http::response('Error', 503),
            'https://rates.dolarvzla.com/*' => Http::response('Error', 503),
        ]);

        comoUsuario(usuarioCon(Permission::FinanzasTasaUpdate))
            ->postJson(route('finanzas.tasas.sincronizar'))
            ->assertStatus(502)
            ->assertJsonPath('status', 502);

        $this->artisan('finanzas:sincronizar-bcv')->assertFailed();
    });
});
