<?php

namespace App\Services\Documentos;

use App\Enums\Documentos\AmbitoPlantilla;
use App\Enums\Documentos\TipoDocumentoOficial;

/**
 * Catálogo oficial de marcadores `${...}` admitidos por cada plantilla `.docx`
 * del MPPE y constancias (docs/fases/fase-4-documentos.md §5.3).
 */
final class MarcadoresPlantilla
{
    /** @return list<array{grupo: string, marcadores: list<array{clave: string, descripcion: string}>}> */
    public static function catalogo(TipoDocumentoOficial $tipo, AmbitoPlantilla $ambito): array
    {
        $grupos = [
            [
                'grupo' => 'Plantel y autoridades',
                'marcadores' => [
                    ['clave' => 'plantel_nombre', 'descripcion' => 'Nombre oficial del plantel'],
                    ['clave' => 'plantel_nombre_corto', 'descripcion' => 'Nombre corto del plantel'],
                    ['clave' => 'plantel_codigo_dea', 'descripcion' => 'Código DEA del MPPE'],
                    ['clave' => 'plantel_rif', 'descripcion' => 'RIF institucional'],
                    ['clave' => 'plantel_dependencia', 'descripcion' => 'Dependencia (Privada, etc.)'],
                    ['clave' => 'plantel_entidad', 'descripcion' => 'Entidad federal / Estado'],
                    ['clave' => 'plantel_municipio', 'descripcion' => 'Municipio'],
                    ['clave' => 'plantel_parroquia', 'descripcion' => 'Parroquia'],
                    ['clave' => 'plantel_ciudad', 'descripcion' => 'Ciudad'],
                    ['clave' => 'plantel_zona_educativa', 'descripcion' => 'CDCE / Zona Educativa'],
                    ['clave' => 'plantel_direccion', 'descripcion' => 'Dirección del plantel'],
                    ['clave' => 'plantel_telefono', 'descripcion' => 'Teléfono'],
                    ['clave' => 'plantel_correo', 'descripcion' => 'Correo institucional'],
                    ['clave' => 'director_nombre', 'descripcion' => 'Nombre del/la Director(a)'],
                    ['clave' => 'director_cedula', 'descripcion' => 'Cédula del/la Director(a)'],
                    ['clave' => 'coordinador_nombre', 'descripcion' => 'Nombre del/la Coord. de Evaluación'],
                    ['clave' => 'coordinador_cedula', 'descripcion' => 'Cédula del/la Coord. de Evaluación'],
                    ['clave' => 'fecha_emision', 'descripcion' => 'Fecha de emisión (dd/mm/aaaa)'],
                    ['clave' => 'fecha_emision_larga', 'descripcion' => 'Fecha larga (ej. 18 de diciembre de 2026)'],
                    ['clave' => 'mes_emision', 'descripcion' => 'Mes de emisión en texto'],
                    ['clave' => 'ano_emision', 'descripcion' => 'Año de emisión (4 dígitos)'],
                ],
            ],
        ];

        if ($tipo === TipoDocumentoOficial::ResumenFinal && $ambito === AmbitoPlantilla::MediaTecnica) {
            $grupos[] = [
                'grupo' => 'Encabezado de sección',
                'marcadores' => [
                    ['clave' => 'periodo_nombre', 'descripcion' => 'Periodo escolar (ej. 2025-2026)'],
                    ['clave' => 'plan_nombre', 'descripcion' => 'Nombre del plan / mención'],
                    ['clave' => 'plan_codigo_ministerio', 'descripcion' => 'Código del plan MPPE'],
                    ['clave' => 'grado_nombre', 'descripcion' => 'Año cursado'],
                    ['clave' => 'seccion_nombre', 'descripcion' => 'Letra de la sección'],
                    ['clave' => 'tipo_evaluacion', 'descripcion' => 'Tipo (Final / Revisión / Materia pendiente)'],
                    ['clave' => 'mes_ano', 'descripcion' => 'Mes y año de evaluación'],
                    ['clave' => 'total_estudiantes', 'descripcion' => 'Total de estudiantes activos'],
                    ['clave' => 'total_masculino', 'descripcion' => 'Total sexo masculino'],
                    ['clave' => 'total_femenino', 'descripcion' => 'Total sexo femenino'],
                ],
            ];
            $grupos[] = [
                'grupo' => 'Filas de estudiantes (clona desde ${est_num})',
                'marcadores' => [
                    ['clave' => 'est_num', 'descripcion' => 'N.º de orden (ancla de fila repetible)'],
                    ['clave' => 'est_cedula', 'descripcion' => 'Cédula con nacionalidad'],
                    ['clave' => 'est_apellidos', 'descripcion' => 'Apellidos del estudiante'],
                    ['clave' => 'est_nombres', 'descripcion' => 'Nombres del estudiante'],
                    ['clave' => 'est_nombre_completo', 'descripcion' => 'Apellidos y nombres'],
                    ['clave' => 'est_sexo', 'descripcion' => 'Sexo (M / F)'],
                    ['clave' => 'est_fecha_nacimiento', 'descripcion' => 'Fecha de nacimiento'],
                    ['clave' => 'est_lugar_nacimiento', 'descripcion' => 'Lugar de nacimiento'],
                    ['clave' => 'est_estado_nacimiento', 'descripcion' => 'Estado de nacimiento'],
                    ['clave' => 'est_mat_1', 'descripcion' => 'Definitiva materia 1 (hasta est_mat_15)'],
                    ['clave' => 'est_aprobadas', 'descripcion' => 'Cantidad de materias aprobadas'],
                    ['clave' => 'est_reprobadas', 'descripcion' => 'Cantidad de materias reprobadas'],
                    ['clave' => 'est_observacion', 'descripcion' => 'Observación de cierre'],
                ],
            ];
            $grupos[] = [
                'grupo' => 'Filas de materias y docentes (clona desde ${mat_num})',
                'marcadores' => [
                    ['clave' => 'mat_num', 'descripcion' => 'N.º de materia (ancla de fila repetible)'],
                    ['clave' => 'mat_codigo', 'descripcion' => 'Código de la materia'],
                    ['clave' => 'mat_nombre', 'descripcion' => 'Nombre de la materia'],
                    ['clave' => 'mat_nombre_corto', 'descripcion' => 'Abreviatura de la materia'],
                    ['clave' => 'mat_docente_nombre', 'descripcion' => 'Docente asignado'],
                    ['clave' => 'mat_docente_cedula', 'descripcion' => 'Cédula del docente'],
                ],
            ];
        } elseif ($tipo === TipoDocumentoOficial::ResumenFinal && $ambito === AmbitoPlantilla::Primaria) {
            $grupos[] = [
                'grupo' => 'Encabezado de sección',
                'marcadores' => [
                    ['clave' => 'periodo_nombre', 'descripcion' => 'Periodo escolar'],
                    ['clave' => 'plan_nombre', 'descripcion' => 'Plan de estudio'],
                    ['clave' => 'plan_codigo_ministerio', 'descripcion' => 'Código del plan MPPE'],
                    ['clave' => 'grado_nombre', 'descripcion' => 'Grado'],
                    ['clave' => 'seccion_nombre', 'descripcion' => 'Letra de la sección'],
                    ['clave' => 'mes_ano', 'descripcion' => 'Mes y año de cierre'],
                    ['clave' => 'docente_guia_nombre', 'descripcion' => 'Nombre del docente guía'],
                    ['clave' => 'docente_guia_cedula', 'descripcion' => 'Cédula del docente guía'],
                    ['clave' => 'total_estudiantes', 'descripcion' => 'Total de estudiantes activos'],
                    ['clave' => 'total_masculino', 'descripcion' => 'Total sexo masculino'],
                    ['clave' => 'total_femenino', 'descripcion' => 'Total sexo femenino'],
                ],
            ];
            $grupos[] = [
                'grupo' => 'Filas de estudiantes (clona desde ${est_num})',
                'marcadores' => [
                    ['clave' => 'est_num', 'descripcion' => 'N.º de orden (ancla de fila repetible)'],
                    ['clave' => 'est_cedula', 'descripcion' => 'Cédula con nacionalidad'],
                    ['clave' => 'est_apellidos', 'descripcion' => 'Apellidos del estudiante'],
                    ['clave' => 'est_nombres', 'descripcion' => 'Nombres del estudiante'],
                    ['clave' => 'est_sexo', 'descripcion' => 'Sexo (M / F)'],
                    ['clave' => 'est_fecha_nacimiento', 'descripcion' => 'Fecha de nacimiento'],
                    ['clave' => 'est_literal_l1', 'descripcion' => 'Literal predominante 1.º lapso'],
                    ['clave' => 'est_literal_l2', 'descripcion' => 'Literal predominante 2.º lapso'],
                    ['clave' => 'est_literal_l3', 'descripcion' => 'Literal predominante 3.º lapso'],
                    ['clave' => 'est_literal_final', 'descripcion' => 'Literal final anual confirmado (A–E)'],
                    ['clave' => 'est_apreciacion_final', 'descripcion' => 'Apreciación descriptiva final'],
                    ['clave' => 'est_situacion', 'descripcion' => 'Situación (Promovido / No promovido / Pendiente)'],
                ],
            ];
        } elseif ($tipo === TipoDocumentoOficial::NotasCertificadas) {
            $grupos[] = [
                'grupo' => 'Estudiante y plan',
                'marcadores' => [
                    ['clave' => 'est_cedula', 'descripcion' => 'Cédula del estudiante'],
                    ['clave' => 'est_nacionalidad', 'descripcion' => 'Nacionalidad (V / E)'],
                    ['clave' => 'est_apellidos', 'descripcion' => 'Apellidos del estudiante'],
                    ['clave' => 'est_nombres', 'descripcion' => 'Nombres del estudiante'],
                    ['clave' => 'est_fecha_nacimiento', 'descripcion' => 'Fecha de nacimiento'],
                    ['clave' => 'est_lugar_nacimiento', 'descripcion' => 'Lugar de nacimiento'],
                    ['clave' => 'est_estado_nacimiento', 'descripcion' => 'Estado de nacimiento'],
                    ['clave' => 'plan_nombre', 'descripcion' => 'Mención / Plan de estudio'],
                    ['clave' => 'plan_codigo_ministerio', 'descripcion' => 'Código del plan MPPE'],
                    ['clave' => 'lugar_fecha', 'descripcion' => 'Lugar y fecha de expedición'],
                ],
            ];
            $grupos[] = [
                'grupo' => 'Filas de calificaciones (clona desde ${fila_grado})',
                'marcadores' => [
                    ['clave' => 'fila_grado', 'descripcion' => 'Grado / Año (ancla de fila repetible)'],
                    ['clave' => 'fila_periodo', 'descripcion' => 'Periodo escolar'],
                    ['clave' => 'fila_materia', 'descripcion' => 'Nombre de la materia'],
                    ['clave' => 'fila_nota_num', 'descripcion' => 'Calificación en número (01–20)'],
                    ['clave' => 'fila_nota_letras', 'descripcion' => 'Calificación en letras (ej. DIECIOCHO)'],
                    ['clave' => 'fila_tipo_eval', 'descripcion' => 'Tipo evaluación (F Final / R Revisión / P Pendiente)'],
                    ['clave' => 'fila_mes_ano', 'descripcion' => 'Mes y año de aprobación'],
                    ['clave' => 'fila_plantel_codigo', 'descripcion' => 'Código DEA del plantel'],
                ],
            ];
        } elseif ($tipo === TipoDocumentoOficial::ConstanciaEstudios) {
            $grupos[] = [
                'grupo' => 'Datos de la constancia',
                'marcadores' => [
                    ['clave' => 'est_cedula', 'descripcion' => 'Cédula del estudiante'],
                    ['clave' => 'est_nacionalidad', 'descripcion' => 'Nacionalidad (V / E)'],
                    ['clave' => 'est_apellidos', 'descripcion' => 'Apellidos del estudiante'],
                    ['clave' => 'est_nombres', 'descripcion' => 'Nombres del estudiante'],
                    ['clave' => 'est_nombre_completo', 'descripcion' => 'Nombres y apellidos'],
                    ['clave' => 'est_fecha_nacimiento', 'descripcion' => 'Fecha de nacimiento'],
                    ['clave' => 'grado_nombre', 'descripcion' => 'Grado / Año cursado'],
                    ['clave' => 'seccion_nombre', 'descripcion' => 'Letra de la sección'],
                    ['clave' => 'plan_nombre', 'descripcion' => 'Plan de estudio / Mención'],
                    ['clave' => 'periodo_nombre', 'descripcion' => 'Periodo escolar'],
                    ['clave' => 'destinatario', 'descripcion' => 'Destinatario (por defecto «A quien pueda interesar»)'],
                    ['clave' => 'motivo', 'descripcion' => 'Motivo o propósito opcional'],
                ],
            ];
        }

        return $grupos;
    }

    /**
     * Lista plana de todas las claves válidas para un slot (incluyendo `est_mat_1..15`
     * y `mat_col_1..15` en Resumen Final de Media Técnica).
     *
     * @return list<string>
     */
    public static function clavesValidas(TipoDocumentoOficial $tipo, AmbitoPlantilla $ambito): array
    {
        $claves = [];
        foreach (self::catalogo($tipo, $ambito) as $grupo) {
            foreach ($grupo['marcadores'] as $m) {
                $claves[] = $m['clave'];
            }
        }

        if ($tipo === TipoDocumentoOficial::ResumenFinal && $ambito === AmbitoPlantilla::MediaTecnica) {
            for ($i = 1; $i <= 15; $i++) {
                $claves[] = "est_mat_{$i}";
                $claves[] = "mat_col_{$i}";
            }
        }

        return array_values(array_unique($claves));
    }

    /**
     * Compara las variables extraídas de un `.docx` con las claves válidas del slot.
     *
     * @param  list<string>  $detectadas
     * @return array{detectadas: list<string>, desconocidas: list<string>}
     */
    public static function analizar(TipoDocumentoOficial $tipo, AmbitoPlantilla $ambito, array $detectadas): array
    {
        $unicas = array_values(array_unique($detectadas));
        $validas = array_flip(self::clavesValidas($tipo, $ambito));
        $desconocidas = array_values(array_filter($unicas, fn (string $v) => ! isset($validas[$v])));

        return [
            'detectadas' => $unicas,
            'desconocidas' => $desconocidas,
        ];
    }
}
