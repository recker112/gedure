<?php

use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Illuminate\Http\UploadedFile;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\CSV\Options as CsvWriterOptions;
use OpenSpout\Writer\CSV\Writer as CsvWriter;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;

/**
 * Helpers compartidos para tests del módulo Usuarios (estudiantes y vínculos,
 * docs/fases/fase-1-usuarios.md §7).
 */

/** Crea un estudiante vinculado a `$representante` (le asigna el rol si falta). */
function estudianteDe(
    User $representante,
    array $atributos = [],
    Parentesco $parentesco = Parentesco::Madre,
    bool $principal = true,
): Estudiante {
    if (! $representante->hasRole(Role::Representante)) {
        $representante->assignRole(Role::Representante);
    }

    $estudiante = Estudiante::factory()->create($atributos);
    $estudiante->representantes()->attach($representante->id, [
        'parentesco' => $parentesco->value,
        'principal' => $principal,
    ]);

    return $estudiante->fresh('representantes');
}

/** Crea un representante y lo vincula con los estudiantes dados. */
function representanteCon(Estudiante ...$estudiantes): User
{
    $representante = usuarioCon(Role::Representante);

    foreach ($estudiantes as $estudiante) {
        $estudiante->representantes()->attach($representante->id, [
            'parentesco' => Parentesco::Padre->value,
            'principal' => ! $estudiante->representantes()->wherePivot('principal', true)->exists(),
        ]);
    }

    return $representante->fresh('estudiantes');
}

/**
 * Construye un `UploadedFile` real en `.xlsx` o `.csv` a partir de un arreglo
 * de filas (la primera es la cabecera; si son asociativas, usa las claves como
 * cabecera).
 *
 * @param  list<array<int|string, mixed>>  $filas
 */
function archivoImportacion(
    array $filas,
    string $formato = 'xlsx',
    string $delimitador = ';',
    string $nombre = 'importacion',
): UploadedFile {
    $temp = tempnam(sys_get_temp_dir(), 'gedure_imp_');
    $ruta = "{$temp}.{$formato}";
    @unlink($temp);

    $matriz = $filas;
    if ($filas !== [] && ! array_is_list($filas[0])) {
        $cabeceras = array_keys($filas[0]);
        $matriz = [$cabeceras];
        foreach ($filas as $fila) {
            $matriz[] = array_map(fn (string $k) => $fila[$k] ?? '', $cabeceras);
        }
    }

    if ($formato === 'csv') {
        $writer = new CsvWriter(new CsvWriterOptions(FIELD_DELIMITER: $delimitador, SHOULD_ADD_BOM: true));
        $writer->openToFile($ruta);
    } else {
        $writer = new XlsxWriter;
        $writer->openToFile($ruta);
        $writer->getCurrentSheet()->setName('Datos');
    }

    foreach ($matriz as $fila) {
        $writer->addRow(Row::fromValues(array_values($fila), detectFormulas: false));
    }
    $writer->close();

    $mime = $formato === 'csv'
        ? 'text/csv'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    return new UploadedFile($ruta, "{$nombre}.{$formato}", $mime, null, true);
}
