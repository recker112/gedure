<?php

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Documentos\EstadoLoteDocumento;
use App\Enums\Documentos\TipoDocumentoOficial;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Notas\OrigenNota;
use App\Enums\Permission;
use App\Enums\QueueName;
use App\Enums\Role;
use App\Jobs\Documentos\GenerarDocumentoOficial;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Documentos\DocumentoEmitido;
use App\Models\Documentos\PlantillaDocumento;
use App\Models\Notas\CalificacionFinalPrimaria;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\Usuarios\Estudiante;
use App\Services\Documentos\Oficiales\ResumenFinalGenerator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

/** Extrae el XML principal (`word/document.xml`) de un archivo `.docx` en disco `local`. */
function leerXmlDocx(string $rutaLocal): string
{
    $bytes = (string) Storage::disk('local')->get($rutaLocal);
    $tmp = tempnam(sys_get_temp_dir(), 'gedure_test_docx_');
    file_put_contents($tmp, $bytes);

    $zip = new ZipArchive;
    $zip->open($tmp);
    $xml = (string) $zip->getFromName('word/document.xml');
    $zip->close();
    @unlink($tmp);

    return $xml;
}

/**
 * Crea escenario con periodo, 3 lapsos, plan, grado, 2 materias y 1 estudiante inscrito.
 *
 * @return array{periodo: PeriodoEscolar, lapsos: array<int, Lapso>, seccion: Seccion, materias: list<Materia>, inscripcion: Inscripcion, estudiante: Estudiante}
 */
function crearEscenarioOficiales(EscalaEvaluacion $escala = EscalaEvaluacion::Numerica, string $nombrePeriodo = '2025-2026'): array
{
    $profesor = usuarioCon(Role::Profesor);

    $periodo = PeriodoEscolar::query()->create([
        'nombre' => $nombrePeriodo,
        'fecha_inicio' => '2025-09-15',
        'fecha_fin' => '2026-07-15',
        'estado' => EstadoPeriodo::Activo,
        'abierto_at' => now(),
    ]);

    $fechas = [
        1 => ['2025-09-15', '2025-12-15'],
        2 => ['2026-01-10', '2026-03-31'],
        3 => ['2026-04-06', '2026-07-10'],
    ];

    $lapsos = [];
    foreach ([1, 2, 3] as $n) {
        $lapsos[$n] = Lapso::query()->create([
            'periodo_escolar_id' => $periodo->id,
            'numero' => $n,
            'nombre' => "{$n}.º Lapso",
            'fecha_inicio' => $fechas[$n][0],
            'fecha_fin' => $fechas[$n][1],
            'estado' => EstadoLapso::Cerrado,
            'carga_abierta' => false,
        ]);
    }

    $plan = PlanEstudio::query()->create([
        'nombre' => $escala === EscalaEvaluacion::Numerica ? 'Telemática' : 'Educación Primaria',
        'codigo_ministerio' => $escala === EscalaEvaluacion::Numerica ? '31019' : '11001',
        'nivel' => $escala === EscalaEvaluacion::Numerica ? NivelEducativo::MediaTecnica : NivelEducativo::Primaria,
        'escala' => $escala,
        'activo' => true,
    ]);

    $grado = Grado::query()->create([
        'plan_estudio_id' => $plan->id,
        'nombre' => $escala === EscalaEvaluacion::Numerica ? '4.º Año' : '5.º Grado',
        'nombre_corto' => $escala === EscalaEvaluacion::Numerica ? '4.º' : '5.º',
        'orden' => 4,
    ]);

    $mat1 = Materia::query()->firstOrCreate(
        ['nombre' => 'Matemática'],
        [
            'codigo' => 'MAT-'.uniqid(),
            'nombre_corto' => 'MAT',
            'es_pasantia' => false,
            'activa' => true,
        ],
    );
    $mat2 = Materia::query()->firstOrCreate(
        ['nombre' => 'Física'],
        [
            'codigo' => 'FIS-'.uniqid(),
            'nombre_corto' => 'FIS',
            'es_pasantia' => false,
            'activa' => true,
        ],
    );

    PensumMateria::query()->create(['grado_id' => $grado->id, 'materia_id' => $mat1->id, 'orden' => 1]);
    PensumMateria::query()->create(['grado_id' => $grado->id, 'materia_id' => $mat2->id, 'orden' => 2]);

    $seccion = Seccion::query()->create([
        'periodo_escolar_id' => $periodo->id,
        'grado_id' => $grado->id,
        'letra' => 'A',
        'docente_guia_id' => $profesor->id,
    ]);

    Asignacion::query()->create([
        'seccion_id' => $seccion->id,
        'materia_id' => $mat1->id,
        'profesor_id' => $profesor->id,
    ]);

    $estudiante = Estudiante::factory()->create([
        'nombres' => 'Valeria Sofía',
        'apellidos' => 'Castillo Pérez',
    ]);

    $inscripcion = Inscripcion::query()->create([
        'periodo_escolar_id' => $periodo->id,
        'seccion_id' => $seccion->id,
        'estudiante_id' => $estudiante->id,
        'numero_lista' => 1,
        'estado' => EstadoInscripcion::Activa,
        'fecha_inscripcion' => '2025-09-15',
        'inscrito_por' => $profesor->id,
    ]);

    return [
        'periodo' => $periodo,
        'lapsos' => $lapsos,
        'seccion' => $seccion,
        'materias' => [$mat1, $mat2],
        'inscripcion' => $inscripcion,
        'estudiante' => $estudiante,
    ];
}

describe('Documentos · Plantillas Word (.docx)', function () {
    test('lista los 4 slots base, permite subir una plantilla personalizada, detectar variables desconocidas, descargar y restaurar', function () {
        Storage::fake('local');
        $admin = usuarioCon(Permission::DocumentosPlantillaUpdate);

        $resList = comoUsuario($admin)->getJson('/api/v1/documentos/plantillas')->assertOk();
        expect($resList->json('data'))->toHaveCount(4);

        $constanciaSlot = collect($resList->json('data'))->firstWhere('tipo', TipoDocumentoOficial::ConstanciaEstudios->value);
        expect($constanciaSlot['es_personalizada'])->toBeFalse();
        expect($constanciaSlot['variables_desconocidas'])->toBe([]);
        expect($constanciaSlot['variables_detectadas'])->toContain('est_nombre_completo');

        $slotId = $constanciaSlot['id'];

        // Descargar plantilla base
        $resBase = comoUsuario($admin)->get("/api/v1/documentos/plantillas/{$slotId}/descargar?base=1");
        $resBase->assertOk();
        expect($resBase->headers->get('Content-Type'))
            ->toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');

        // Construir copia personalizada con una variable desconocida inyectada en word/document.xml
        $plantillaModel = PlantillaDocumento::findOrFail($slotId);
        $tmpCustom = tempnam(sys_get_temp_dir(), 'gedure_custom_').'.docx';
        copy($plantillaModel->rutaBaseAbsoluta(), $tmpCustom);
        $zip = new ZipArchive;
        $zip->open($tmpCustom);
        $xml = (string) $zip->getFromName('word/document.xml');
        $zip->addFromString('word/document.xml', str_replace('${motivo}', '${motivo} ${variable_inventada}', $xml));
        $zip->close();

        $upload = new UploadedFile($tmpCustom, 'constancia-mppe-oficial.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', null, true);

        comoUsuario($admin)
            ->post("/api/v1/documentos/plantillas/{$slotId}/archivo", ['archivo' => $upload], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.es_personalizada', true)
            ->assertJsonPath('data.nombre_original', 'constancia-mppe-oficial.docx')
            ->assertJsonPath('data.variables_desconocidas', ['variable_inventada']);

        @unlink($tmpCustom);

        // Rechaza archivo dañado / no docx
        $falso = UploadedFile::fake()->create('malo.docx', 5, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        comoUsuario($admin)
            ->post("/api/v1/documentos/plantillas/{$slotId}/archivo", ['archivo' => $falso], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['archivo']);

        // Restaurar plantilla base
        comoUsuario($admin)
            ->deleteJson("/api/v1/documentos/plantillas/{$slotId}/archivo")
            ->assertOk()
            ->assertJsonPath('data.es_personalizada', false)
            ->assertJsonPath('data.variables_desconocidas', []);
    });
});

describe('Documentos · Emisión de documentos oficiales (.docx)', function () {
    test('encola y genera Resumen Final de Media Técnica y Primaria en la cola default', function () {
        Storage::fake('local');
        Queue::fake();

        $admin = usuarioCon(Role::Admin);
        $escMt = crearEscenarioOficiales(EscalaEvaluacion::Numerica);
        [$mat1, $mat2] = $escMt['materias'];

        foreach ([1, 2, 3] as $n) {
            NotaLapso::query()->create([
                'inscripcion_id' => $escMt['inscripcion']->id,
                'materia_id' => $mat1->id,
                'lapso_id' => $escMt['lapsos'][$n]->id,
                'nota_numerica' => 18,
                'origen' => OrigenNota::Directa,
                'cargada_por' => $admin->id,
            ]);
            NotaLapso::query()->create([
                'inscripcion_id' => $escMt['inscripcion']->id,
                'materia_id' => $mat2->id,
                'lapso_id' => $escMt['lapsos'][$n]->id,
                'nota_numerica' => 14,
                'origen' => OrigenNota::Directa,
                'cargada_por' => $admin->id,
            ]);
        }

        $res = comoUsuario($admin)
            ->postJson('/api/v1/documentos/oficiales/resumen-final', [
                'seccion_id' => $escMt['seccion']->id,
                'tipo_evaluacion' => 'final',
                'mes_ano' => 'JULIO 2026',
            ])
            ->assertStatus(202)
            ->assertJsonPath('data.estado', EstadoLoteDocumento::Pendiente->value);

        $docId = $res->json('data.id');
        Queue::assertPushedOn(QueueName::Default->value, GenerarDocumentoOficial::class, fn ($j) => $j->documentoId === $docId);

        (new GenerarDocumentoOficial($docId))->handle(app(ResumenFinalGenerator::class));

        $doc = DocumentoEmitido::findOrFail($docId);
        expect($doc->estado)->toBe(EstadoLoteDocumento::Completado);
        Storage::disk('local')->assertExists($doc->archivo);

        $xml = leerXmlDocx($doc->archivo);
        expect($xml)->toContain('Castillo Pérez, Valeria Sofía');
        expect($xml)->toContain('JULIO 2026');
        expect($xml)->toContain('18');
        expect($xml)->not->toContain('${est_num}');

        // Descargar .docx
        comoUsuario($admin)
            ->get("/api/v1/documentos/oficiales/{$docId}/descargar")
            ->assertOk();

        // Primaria
        $escPri = crearEscenarioOficiales(EscalaEvaluacion::Literal, '2026-2027');
        CalificacionFinalPrimaria::query()->create([
            'inscripcion_id' => $escPri['inscripcion']->id,
            'nota_literal' => NotaLiteral::A,
            'apreciacion_final' => 'Excelente desempeño integral.',
            'confirmada_por' => $admin->id,
            'confirmada_at' => now(),
        ]);

        $resPri = comoUsuario($admin)
            ->postJson('/api/v1/documentos/oficiales/resumen-final', [
                'seccion_id' => $escPri['seccion']->id,
            ])
            ->assertStatus(202);

        $docPriId = $resPri->json('data.id');
        (new GenerarDocumentoOficial($docPriId))->handle(app(ResumenFinalGenerator::class));
        $docPri = DocumentoEmitido::findOrFail($docPriId);

        $xmlPri = leerXmlDocx($docPri->archivo);
        expect($xmlPri)->toContain('Castillo Pérez');
        expect($xmlPri)->toContain('Promovido');
        expect($xmlPri)->toContain('Excelente desempeño integral.');
    });

    test('genera Notas Certificadas en Media Técnica con notas en letras y tipo F/R y rechaza Primaria (422)', function () {
        Storage::fake('local');
        $admin = usuarioCon(Role::Admin);
        $esc = crearEscenarioOficiales(EscalaEvaluacion::Numerica);
        [$mat1, $mat2] = $esc['materias'];

        foreach ([1, 2, 3] as $n) {
            NotaLapso::query()->create([
                'inscripcion_id' => $esc['inscripcion']->id,
                'materia_id' => $mat1->id,
                'lapso_id' => $esc['lapsos'][$n]->id,
                'nota_numerica' => 18,
                'origen' => OrigenNota::Directa,
                'cargada_por' => $admin->id,
            ]);
            NotaLapso::query()->create([
                'inscripcion_id' => $esc['inscripcion']->id,
                'materia_id' => $mat2->id,
                'lapso_id' => $esc['lapsos'][$n]->id,
                'nota_numerica' => 8,
                'origen' => OrigenNota::Directa,
                'cargada_por' => $admin->id,
            ]);
        }

        RevisionFinal::query()->create([
            'inscripcion_id' => $esc['inscripcion']->id,
            'materia_id' => $mat2->id,
            'forma' => 1,
            'nota_numerica' => 13,
            'registrada_por' => $admin->id,
        ]);

        $res = comoUsuario($admin)
            ->postJson('/api/v1/documentos/oficiales/notas-certificadas', [
                'estudiante_id' => $esc['estudiante']->id,
                'lugar_fecha' => 'Caracas, 18 de diciembre de 2026',
            ])
            ->assertStatus(201)
            ->assertJsonPath('data.estado', EstadoLoteDocumento::Completado->value)
            ->assertJsonPath('data.descargable', true);

        $doc = DocumentoEmitido::findOrFail($res->json('data.id'));
        $xml = leerXmlDocx($doc->archivo);
        expect($xml)->toContain('DIECIOCHO');
        expect($xml)->toContain('TRECE');
        expect($xml)->toContain('Caracas, 18 de diciembre de 2026');

        // Estudiante sin historial en Media Técnica -> 422 sin dejar registro huérfano
        $estSinMt = Estudiante::factory()->create();
        $antes = DocumentoEmitido::count();

        comoUsuario($admin)
            ->postJson('/api/v1/documentos/oficiales/notas-certificadas', [
                'estudiante_id' => $estSinMt->id,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['estudiante_id']);

        expect(DocumentoEmitido::count())->toBe($antes);
    });

    test('genera Constancia de Estudios, filtra el historial y aplica permisos', function () {
        Storage::fake('local');
        $admin = usuarioCon(Role::Admin);
        $esc = crearEscenarioOficiales(EscalaEvaluacion::Numerica);

        $res = comoUsuario($admin)
            ->postJson('/api/v1/documentos/oficiales/constancia-estudios', [
                'estudiante_id' => $esc['estudiante']->id,
                'periodo_escolar_id' => $esc['periodo']->id,
                'destinatario' => 'Departamento de Recursos Humanos',
                'motivo' => 'trámite de seguro escolar',
                'fecha_emision' => '2026-02-10',
            ])
            ->assertStatus(201)
            ->assertJsonPath('data.estado', EstadoLoteDocumento::Completado->value);

        $doc = DocumentoEmitido::findOrFail($res->json('data.id'));
        $xml = leerXmlDocx($doc->archivo);
        expect($xml)->toContain('Valeria Sofía Castillo Pérez');
        expect($xml)->toContain('Departamento de Recursos Humanos');
        expect($xml)->toContain('trámite de seguro escolar');
        expect($xml)->toContain('10 de febrero de 2026');

        // Historial paginado y filtrado
        comoUsuario($admin)
            ->getJson('/api/v1/documentos/oficiales?tipo=constancia_estudios&estudiante_id='.$esc['estudiante']->id)
            ->assertOk()
            ->assertJsonPath('meta.total', 1);

        // Permisos: solo show puede consultar y descargar, no emitir
        $soloShow = usuarioCon(Permission::DocumentosOficialShow);
        comoUsuario($soloShow)->getJson('/api/v1/documentos/oficiales')->assertOk();
        comoUsuario($soloShow)->get("/api/v1/documentos/oficiales/{$doc->id}/descargar")->assertOk();
        comoUsuario($soloShow)
            ->postJson('/api/v1/documentos/oficiales/constancia-estudios', [
                'estudiante_id' => $esc['estudiante']->id,
                'periodo_escolar_id' => $esc['periodo']->id,
            ])
            ->assertForbidden();
    });
});
