<?php

namespace App\Services\Academico;

use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use Illuminate\Support\Str;

/**
 * Resuelve el valor de la columna opcional `seccion` (alias `curso`) durante la
 * importación masiva de `representantes_estudiantes`
 * (docs/fases/fase-2-academico.md §4.4, decisión 3).
 *
 * Precarga en memoria las secciones activas del periodo escolar activo (una sola
 * consulta por archivo) y resuelve primero por `codigo` exacto y luego por
 * `grado + letra` (`3.er Año A`, `3er Año A`, `3A A`, `3A-A`).
 */
class ResolutorSeccionImportacion
{
    private bool $cargado = false;

    private ?PeriodoEscolar $periodoActivo = null;

    /** @var array<string, Seccion> */
    private array $porCodigo = [];

    /** @var array<string, list<Seccion>> */
    private array $porEtiqueta = [];

    /**
     * @return array{seccion: ?Seccion, error: ?string}
     */
    public function resolver(string $valor): array
    {
        $this->cargar();

        if ($this->periodoActivo === null) {
            return ['seccion' => null, 'error' => __('usuarios.importacion.sin_periodo_activo')];
        }

        $clave = self::normalizar($valor);
        if ($clave === '') {
            return ['seccion' => null, 'error' => __('usuarios.importacion.seccion_no_encontrada', ['valor' => $valor])];
        }

        if (isset($this->porCodigo[$clave])) {
            return ['seccion' => $this->porCodigo[$clave], 'error' => null];
        }

        $coincidencias = $this->porEtiqueta[$clave] ?? [];
        if (count($coincidencias) === 1) {
            return ['seccion' => $coincidencias[0], 'error' => null];
        }

        if (count($coincidencias) > 1) {
            return ['seccion' => null, 'error' => __('usuarios.importacion.seccion_ambigua', ['valor' => $valor])];
        }

        return ['seccion' => null, 'error' => __('usuarios.importacion.seccion_no_encontrada', ['valor' => $valor])];
    }

    private function cargar(): void
    {
        if ($this->cargado) {
            return;
        }
        $this->cargado = true;

        $this->periodoActivo = PeriodoEscolar::query()->activo()->first();
        if ($this->periodoActivo === null) {
            return;
        }

        $secciones = Seccion::query()
            ->with('grado')
            ->where('periodo_escolar_id', $this->periodoActivo->id)
            ->where('activa', true)
            ->get();

        foreach ($secciones as $seccion) {
            if ($seccion->codigo !== null && $seccion->codigo !== '') {
                $this->porCodigo[self::normalizar($seccion->codigo)] = $seccion;
            }

            $etiquetas = [
                $seccion->grado->nombre.' '.$seccion->letra,
                $seccion->grado->nombre_corto.' '.$seccion->letra,
                $seccion->grado->nombre_corto.'-'.$seccion->letra,
            ];

            $clavesVistas = [];
            foreach ($etiquetas as $etiqueta) {
                $norm = self::normalizar($etiqueta);
                if ($norm !== '' && ! isset($clavesVistas[$norm])) {
                    $clavesVistas[$norm] = true;
                    $this->porEtiqueta[$norm][] = $seccion;
                }
            }
        }
    }

    /** Normaliza a minúsculas ASCII sin puntos ordinales ni espacios extra. */
    public static function normalizar(string $texto): string
    {
        $sinOrdinales = str_replace(['.', 'º', '°', 'ª'], ['', 'o', 'o', 'a'], $texto);
        $ascii = Str::lower(Str::ascii($sinOrdinales));

        return trim((string) preg_replace('/\s+/', ' ', $ascii));
    }
}
