<?php

use App\Enums\Permission;
use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Models\Usuarios\Estudiante;
use App\Services\Usuarios\ExportarEstudiantes;
use OpenSpout\Reader\XLSX\Reader;

/**
 * Exportación de estudiantes a Excel (`GET /estudiantes/exportar`,
 * docs/fases/fase-1-usuarios.md §4.5).
 */
function leerFilasXlsx(string $binario): array
{
    $tmp = tempnam(sys_get_temp_dir(), 'gedure_xlsx_').'.xlsx';
    file_put_contents($tmp, $binario);

    $filas = [];
    $reader = new Reader;
    $reader->open($tmp);

    foreach ($reader->getSheetIterator() as $sheet) {
        foreach ($sheet->getRowIterator() as $row) {
            $filas[] = $row->toArray();
        }
        break;
    }

    $reader->close();
    @unlink($tmp);

    return $filas;
}

describe('GET /estudiantes/exportar', function () {
    test('exige usuarios.estudiante.exportar (403 sin él)', function () {
        comoUsuario(usuarioCon(Permission::UsuariosEstudianteShow))
            ->get(route('usuarios.estudiantes.exportar'))
            ->assertForbidden();
    });

    test('descarga un .xlsx válido con cabeceras, datos del estudiante y representante principal, respetando filtros', function () {
        $admin = usuarioCon(Role::Admin);
        $madre = usuarioCon(Role::Representante);
        $madre->forceFill([
            'name' => 'Carmen López',
            'username' => '17654321',
            'telefono' => '0414-7654321',
            'email' => 'carmen@colegio.test',
        ])->save();

        estudianteDe($madre, [
            'cedula' => '32111222',
            'nombres' => 'Andrea',
            'apellidos' => 'Beltrán',
            'fecha_nacimiento' => '2013-03-15',
            'sexo' => 'F',
        ], parentesco: Parentesco::Madre, principal: true);

        Estudiante::factory()->create([
            'cedula' => '32999888',
            'nombres' => 'Jorge',
            'apellidos' => 'Castro',
            'fecha_nacimiento' => '2012-08-20',
            'sexo' => 'M',
        ]);

        // Retirado: no sale con el filtro por defecto (estado=activo)
        Estudiante::factory()->retirado()->create(['apellidos' => 'Arias', 'nombres' => 'Retirado']);

        $respuesta = comoUsuario($admin)->get(route('usuarios.estudiantes.exportar'))
            ->assertOk()
            ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

        $filas = leerFilasXlsx($respuesta->streamedContent());

        expect($filas)->toHaveCount(3)
            ->and($filas[0])->toBe(ExportarEstudiantes::CABECERAS)
            ->and($filas[1][0])->toBe('32111222')
            ->and($filas[1][2])->toBe('Beltrán')
            ->and($filas[1][3])->toBe('Andrea')
            ->and($filas[1][4])->toBe('15/03/2013')
            ->and($filas[1][8])->toBe('Carmen López')
            ->and($filas[1][9])->toBe('17654321')
            ->and($filas[1][10])->toBe('Madre')
            ->and($filas[1][11])->toBe('0414-7654321')
            ->and($filas[1][12])->toBe('carmen@colegio.test')
            // Segundo estudiante sin representante
            ->and($filas[2][0])->toBe('32999888')
            ->and($filas[2][8])->toBe('');

        // Filtro sin_representante=1 exporta solo a Jorge
        $filtrada = comoUsuario($admin)->get(route('usuarios.estudiantes.exportar', ['sin_representante' => 1]))->assertOk();
        $filasFiltradas = leerFilasXlsx($filtrada->streamedContent());

        expect($filasFiltradas)->toHaveCount(2)
            ->and($filasFiltradas[1][0])->toBe('32999888');
    });
});
