<?php

use App\Enums\Role;
use App\Enums\Usuarios\EstadoImportacion;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Services\Usuarios\PlantillaImportacion;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;

/**
 * Descarga de plantillas (XLSX/CSV), ida y vuelta de la plantilla rellenada y
 * compatibilidad con los alias de columnas del Excel anterior
 * (docs/fases/fase-1-usuarios.md §4.7 y §7).
 */
describe('GET /importaciones/plantilla', function () {
    test('sin permiso responde 403 y con parámetros inválidos responde 422', function () {
        $sinPermiso = usuarioCon();
        comoUsuario($sinPermiso)
            ->getJson('/api/v1/importaciones/plantilla?tipo=personal')
            ->assertForbidden();

        $admin = usuarioCon(Role::Admin);
        comoUsuario($admin)
            ->getJson('/api/v1/importaciones/plantilla?tipo=otro')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['tipo']);

        comoUsuario($admin)
            ->getJson('/api/v1/importaciones/plantilla?tipo=personal&formato=pdf')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['formato']);
    });

    test('descarga XLSX con hoja Datos (cabeceras en orden + fila de ejemplo) y hoja Instrucciones', function (TipoImportacion $tipo) {
        $admin = usuarioCon(Role::Admin);
        $plantilla = app(PlantillaImportacion::class);

        $res = comoUsuario($admin)
            ->get("/api/v1/importaciones/plantilla?tipo={$tipo->value}&formato=xlsx")
            ->assertOk();

        expect($res->headers->get('content-type'))->toContain('spreadsheetml.sheet');

        $ruta = tempnam(sys_get_temp_dir(), 'tpl_').'.xlsx';
        file_put_contents($ruta, $res->streamedContent());

        $reader = new XlsxReader;
        $reader->open($ruta);

        $hojas = [];
        foreach ($reader->getSheetIterator() as $sheet) {
            $filas = [];
            foreach ($sheet->getRowIterator() as $row) {
                $filas[] = $row->toArray();
            }
            $hojas[$sheet->getName()] = $filas;
        }
        $reader->close();
        @unlink($ruta);

        expect(array_keys($hojas))->toBe(['Datos', 'Instrucciones']);
        expect($hojas['Datos'][0])->toBe($plantilla->cabeceras($tipo));
        expect($hojas['Datos'])->toHaveCount(2);
        expect($hojas['Instrucciones'][0])->toBe(['Columna', 'Obligatoria', 'Formato / Reglas', 'Valores admitidos', 'Ejemplo']);
        expect($hojas['Instrucciones'])->toHaveCount(count($plantilla->cabeceras($tipo)) + 1);
    })->with([
        'representantes_estudiantes' => [TipoImportacion::RepresentantesEstudiantes],
        'personal' => [TipoImportacion::Personal],
    ]);

    test('descarga CSV en UTF-8 con BOM y separador punto y coma', function () {
        $admin = usuarioCon(Role::Admin);
        $plantilla = app(PlantillaImportacion::class);

        $res = comoUsuario($admin)
            ->get('/api/v1/importaciones/plantilla?tipo=personal&formato=csv')
            ->assertOk();

        $contenido = $res->streamedContent();
        expect(str_starts_with($contenido, "\xEF\xBB\xBF"))->toBeTrue();

        $lineas = array_values(array_filter(explode("\n", str_replace("\r", '', substr($contenido, 3)))));
        expect($lineas)->toHaveCount(2);
        expect(str_getcsv($lineas[0], ';'))->toBe($plantilla->cabeceras(TipoImportacion::Personal));
    });

    test('la plantilla descargada y rellenada se importa sin errores (descarta la fila de ejemplo)', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);

        // Descarga la plantilla real XLSX
        $res = comoUsuario($admin)
            ->get('/api/v1/importaciones/plantilla?tipo=representantes_estudiantes&formato=xlsx')
            ->assertOk();

        $orig = tempnam(sys_get_temp_dir(), 'tpl_orig_').'.xlsx';
        file_put_contents($orig, $res->streamedContent());

        // Lee sus filas (cabecera + fila de ejemplo) y añade una fila real
        $reader = new XlsxReader;
        $reader->open($orig);
        $filas = [];
        foreach ($reader->getSheetIterator() as $sheet) {
            if ($sheet->getName() === 'Datos') {
                foreach ($sheet->getRowIterator() as $row) {
                    $filas[] = $row->toArray();
                }
            }
        }
        $reader->close();
        @unlink($orig);

        $filas[] = [
            '11322445566',
            'V',
            'Mateo',
            'Rojas Díaz',
            '20/05/2013',
            'M',
            'Av. Principal, Casa 4, Sector Sur',
            '18234567',
            'Lucía Díaz',
            'lucia.diaz@ejemplo.com',
            '0412-9876543',
            'F',
            'madre',
            'si',
        ];

        $rellena = tempnam(sys_get_temp_dir(), 'tpl_fill_').'.xlsx';
        $writer = new XlsxWriter;
        $writer->openToFile($rellena);
        $writer->getCurrentSheet()->setName('Datos');
        foreach ($filas as $f) {
            $writer->addRow(Row::fromValues($f, detectFormulas: false));
        }
        $writer->close();

        $upload = new UploadedFile($rellena, 'matricula.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true);

        $subida = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::RepresentantesEstudiantes->value,
                'archivo' => $upload,
            ])
            ->assertStatus(202);

        $id = $subida->json('data.id');

        comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id}")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoImportacion::Validada->value)
            ->assertJsonPath('data.resumen.filas', 1)
            ->assertJsonPath('data.resumen.validas', 1)
            ->assertJsonPath('data.resumen.con_error', 0);

        comoUsuario($admin)
            ->postJson("/api/v1/importaciones/{$id}/confirmar")
            ->assertStatus(202);

        expect(Estudiante::where('cedula', '11322445566')->exists())->toBeTrue();
        expect(User::where('username', '18234567')->exists())->toBeTrue();
        @unlink($rellena);
    });

    test('acepta los alias de columnas y valores del Excel anterior e inscribe por curso', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);
        $periodo = PeriodoEscolar::factory()->activo()->create();
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create(['nombre' => 'Telemática']);
        $grado3 = $plan->grados()->where('orden', 3)->firstOrFail();
        $seccion = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado3->id,
            'letra' => 'A',
            'codigo' => '3A-TEL',
        ]);

        $archivo = archivoImportacion([
            [
                'nro' => '1',
                'curso' => '3er Año A',
                'nced' => 'V-11.455.667.78',
                'nomalum' => 'Camila',
                'apelalum' => 'Suárez Pinto',
                'fnac' => '10/08/2011',
                'sexo' => 'Femenino',
                'direcc' => 'Calle Bolívar, Casa 8, Centro',
                'cedrepre' => 'V-15.444.333',
                'representante_nombre' => 'Rosa Pinto',
                'email' => 'rosa.pinto@ejemplo.com',
                'telerepre' => '0414 222 33 44',
                'sexrepre' => 'Femenino',
                'parentes' => 'Abuela(o)',
                'columna_extra' => 'valor',
            ],
        ], 'csv', ',');

        $subida = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::RepresentantesEstudiantes->value,
                'archivo' => $archivo,
            ])
            ->assertStatus(202);

        $id = $subida->json('data.id');

        $estado = comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id}")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoImportacion::Validada->value)
            ->assertJsonPath('data.resumen.validas', 1)
            ->assertJsonPath('data.resumen.con_error', 0);

        // Columna desconocida genera aviso (no error); nro se ignora y curso mapea a seccion
        expect($estado->json('data.resumen.avisos'))->toBe(['columna_extra']);

        comoUsuario($admin)
            ->postJson("/api/v1/importaciones/{$id}/confirmar")
            ->assertStatus(202);

        $estudiante = Estudiante::with(['representantes', 'inscripcionActual'])->where('cedula', '1145566778')->firstOrFail();
        expect($estudiante->representantes)->toHaveCount(1);
        expect($estudiante->representantes[0]->username)->toBe('15444333');
        expect($estudiante->representantes[0]->telefono)->toBe('0414-2223344');
        expect($estudiante->representantes[0]->pivot->parentesco)->toBe(Parentesco::Abuela);
        expect($estudiante->inscripcionActual?->seccion_id)->toBe($seccion->id);
    });
});
